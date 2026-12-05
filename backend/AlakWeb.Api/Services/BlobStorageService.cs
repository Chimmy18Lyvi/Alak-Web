using Azure.Storage.Blobs;
using Azure.Storage.Blobs.Models;

namespace AlakWeb.Api.Services;

public record ParsedBase64Document(
    byte[] Bytes,
    string Formato,
    string NombreArchivo,
    string ContentType
);

public class BlobStorageService
{
    public const int MaxFileSizeBytes = 5 * 1024 * 1024; // 5 MB (ck_documento_tamano)

    private static readonly HashSet<string> AllowedFormats = new(StringComparer.OrdinalIgnoreCase)
    {
        "PDF",
        "JPG",
        "PNG"
    };

    private readonly string _connectionString;
    private readonly string _containerName;

    public BlobStorageService(IConfiguration configuration)
    {
        _connectionString = (configuration["AzureStorage:ConnectionString"] ?? string.Empty).Trim();
        var container = (configuration["AzureStorage:ContainerName"] ?? "alak-archivos").Trim();
        _containerName = string.IsNullOrWhiteSpace(container) ? "alak-archivos" : container;
    }

    public bool IsConfigured => !string.IsNullOrWhiteSpace(_connectionString);

    public string ContainerName => _containerName;

    public ParsedBase64Document ParseBase64Document(
        string? nombreArchivo,
        string? contenidoBase64,
        string? formatoExplicito = null)
    {
        if (string.IsNullOrWhiteSpace(contenidoBase64))
            throw new ArgumentException("El contenido Base64 del archivo es obligatorio.");

        var raw = contenidoBase64.Trim();
        string? mimeFromDataUrl = null;

        if (raw.StartsWith("data:", StringComparison.OrdinalIgnoreCase))
        {
            var commaIndex = raw.IndexOf(',');
            if (commaIndex < 0)
                throw new ArgumentException("El formato Data URL en Base64 no es válido.");

            var header = raw[5..commaIndex];
            var semiIndex = header.IndexOf(';');
            mimeFromDataUrl = (semiIndex >= 0 ? header[..semiIndex] : header).Trim().ToLowerInvariant();
            raw = raw[(commaIndex + 1)..].Trim();
        }

        byte[] bytes;
        try
        {
            bytes = Convert.FromBase64String(raw);
        }
        catch (FormatException)
        {
            throw new ArgumentException("El archivo no contiene una cadena Base64 válida.");
        }

        if (bytes.Length == 0)
            throw new ArgumentException("El archivo enviado está vacío.");

        if (bytes.Length > MaxFileSizeBytes)
            throw new ArgumentException("El archivo excede el tamaño máximo permitido de 5 MB.");

        var formato = ResolveFormat(nombreArchivo, formatoExplicito, mimeFromDataUrl);
        if (formato == null || !AllowedFormats.Contains(formato))
            throw new ArgumentException("Formato de archivo no permitido. Solo se aceptan PDF, JPG o PNG.");

        var safeName = SanitizeFileName(nombreArchivo, formato);
        return new ParsedBase64Document(bytes, formato, safeName, GetContentType(formato));
    }

    public async Task<string> UploadAsync(
        uint idSede,
        string tipoDocumento,
        string formato,
        byte[] contenido,
        CancellationToken cancellationToken = default)
    {
        var containerClient = GetContainerClient();
        await containerClient.CreateIfNotExistsAsync(PublicAccessType.None, cancellationToken: cancellationToken);

        var tipoSlug = SanitizeSlug(tipoDocumento);
        var ext = formato.ToLowerInvariant() == "jpg" ? "jpg" : formato.ToLowerInvariant();
        var blobName = $"sedes/{idSede}/{tipoSlug}_{Guid.NewGuid():N}.{ext}";

        var blobClient = containerClient.GetBlobClient(blobName);
        var options = new BlobUploadOptions
        {
            HttpHeaders = new BlobHttpHeaders
            {
                ContentType = GetContentType(formato)
            }
        };

        await blobClient.UploadAsync(BinaryData.FromBytes(contenido), options, cancellationToken);
        return blobName;
    }

    public async Task<(Stream Stream, string ContentType)?> DownloadAsync(
        string blobName,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(blobName))
            return null;

        var containerClient = GetContainerClient();
        var blobClient = containerClient.GetBlobClient(blobName);

        if (!await blobClient.ExistsAsync(cancellationToken))
            return null;

        var response = await blobClient.DownloadStreamingAsync(cancellationToken: cancellationToken);
        var contentType = string.IsNullOrWhiteSpace(response.Value.Details.ContentType)
            ? "application/octet-stream"
            : response.Value.Details.ContentType;

        return (response.Value.Content, contentType);
    }

    public async Task DeleteIfExistsAsync(string blobName, CancellationToken cancellationToken = default)
    {
        if (!IsConfigured || string.IsNullOrWhiteSpace(blobName))
            return;

        try
        {
            var containerClient = GetContainerClient();
            await containerClient.GetBlobClient(blobName).DeleteIfExistsAsync(cancellationToken: cancellationToken);
        }
        catch
        {
            // No bloquear la respuesta principal si falla la limpieza best-effort
        }
    }

    private BlobContainerClient GetContainerClient()
    {
        if (!IsConfigured)
            throw new InvalidOperationException("AzureStorage:ConnectionString no está configurado.");

        var serviceClient = new BlobServiceClient(_connectionString);
        return serviceClient.GetBlobContainerClient(_containerName);
    }

    private static string? ResolveFormat(string? nombreArchivo, string? formatoExplicito, string? mimeFromDataUrl)
    {
        if (!string.IsNullOrWhiteSpace(formatoExplicito))
        {
            var normalized = NormalizeFormatToken(formatoExplicito);
            if (normalized != null) return normalized;
        }

        if (!string.IsNullOrWhiteSpace(mimeFromDataUrl))
        {
            if (mimeFromDataUrl == "application/pdf") return "PDF";
            if (mimeFromDataUrl is "image/jpeg" or "image/jpg") return "JPG";
            if (mimeFromDataUrl == "image/png") return "PNG";
        }

        var ext = Path.GetExtension(nombreArchivo ?? string.Empty).TrimStart('.').ToUpperInvariant();
        return NormalizeFormatToken(ext);
    }

    private static string? NormalizeFormatToken(string token)
    {
        var upper = token.Trim().TrimStart('.').ToUpperInvariant();
        return upper switch
        {
            "PDF" => "PDF",
            "JPG" or "JPEG" => "JPG",
            "PNG" => "PNG",
            _ => null
        };
    }

    private static string SanitizeFileName(string? nombreArchivo, string formato)
    {
        var clean = Path.GetFileName((nombreArchivo ?? string.Empty).Trim());
        var defaultExt = $".{formato.ToLowerInvariant()}";

        if (string.IsNullOrWhiteSpace(clean))
            clean = $"documento{defaultExt}";
        else if (!Path.HasExtension(clean))
            clean += defaultExt;

        return clean.Length > 255 ? clean[..255] : clean;
    }

    private static string SanitizeSlug(string? raw)
    {
        var chars = (raw ?? "otro")
            .Trim()
            .ToLowerInvariant()
            .Select(c => char.IsLetterOrDigit(c) ? c : '_')
            .ToArray();
        var slug = new string(chars).Trim('_');
        return string.IsNullOrWhiteSpace(slug) ? "documento" : slug;
    }

    private static string GetContentType(string formato) => formato.ToUpperInvariant() switch
    {
        "PDF" => "application/pdf",
        "JPG" => "image/jpeg",
        "PNG" => "image/png",
        _ => "application/octet-stream"
    };
}
