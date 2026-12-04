using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using AlakWeb.Api.Models;

namespace AlakWeb.Api.Services;

public class JwtTokenService
{
    private readonly string _key;
    private readonly string _issuer;
    private readonly string _audience;
    private readonly int _expirationMinutes;

    public JwtTokenService(IConfiguration configuration)
    {
        _key = configuration["Jwt:Key"] ?? throw new InvalidOperationException("Jwt:Key no configurado.");
        _issuer = configuration["Jwt:Issuer"] ?? "AlakWeb.Api";
        _audience = configuration["Jwt:Audience"] ?? "AlakWeb.Frontend";
        _expirationMinutes = int.TryParse(configuration["Jwt:ExpirationMinutes"], out var mins) ? mins : 480;
    }

    public (string Token, DateTime ExpiresAt) GenerateToken(Usuario usuario)
    {
        var now = DateTimeOffset.UtcNow;
        var expires = now.AddMinutes(_expirationMinutes);

        var header = new Dictionary<string, object>
        {
            ["alg"] = "HS256",
            ["typ"] = "JWT"
        };

        var payload = new Dictionary<string, object>
        {
            ["sub"] = usuario.IdUsuario.ToString(),
            ["email"] = usuario.Correo,
            ["name"] = usuario.Nombre,
            ["role"] = usuario.Rol,
            ["iss"] = _issuer,
            ["aud"] = _audience,
            ["iat"] = now.ToUnixTimeSeconds(),
            ["exp"] = expires.ToUnixTimeSeconds()
        };

        if (usuario.IdSede.HasValue)
        {
            payload["idSede"] = usuario.IdSede.Value;
        }

        var headerEncoded = Base64UrlEncode(JsonSerializer.SerializeToUtf8Bytes(header));
        var payloadEncoded = Base64UrlEncode(JsonSerializer.SerializeToUtf8Bytes(payload));
        var signingInput = $"{headerEncoded}.{payloadEncoded}";
        var signature = ComputeSignature(signingInput);

        return ($"{signingInput}.{signature}", expires.UtcDateTime);
    }

    public ClaimsPrincipal? ValidateToken(string token)
    {
        if (string.IsNullOrWhiteSpace(token)) return null;

        var parts = token.Split('.');
        if (parts.Length != 3) return null;

        var signingInput = $"{parts[0]}.{parts[1]}";
        var expectedSig = ComputeSignatureBytes(signingInput);
        byte[] actualSig;

        try
        {
            actualSig = Base64UrlDecode(parts[2]);
        }
        catch
        {
            return null;
        }

        if (actualSig.Length != expectedSig.Length ||
            !CryptographicOperations.FixedTimeEquals(actualSig, expectedSig))
        {
            return null;
        }

        try
        {
            var payloadBytes = Base64UrlDecode(parts[1]);
            using var doc = JsonDocument.Parse(payloadBytes);
            var root = doc.RootElement;

            if (!root.TryGetProperty("exp", out var expProp) ||
                !expProp.TryGetInt64(out var expUnix) ||
                DateTimeOffset.UtcNow.ToUnixTimeSeconds() >= expUnix)
            {
                return null;
            }

            if (root.TryGetProperty("iss", out var issProp) && issProp.GetString() != _issuer)
                return null;

            if (root.TryGetProperty("aud", out var audProp) && audProp.GetString() != _audience)
                return null;

            var claims = new List<Claim>();
            if (root.TryGetProperty("sub", out var subProp) && subProp.GetString() is string sub)
                claims.Add(new Claim(ClaimTypes.NameIdentifier, sub));
            if (root.TryGetProperty("email", out var emailProp) && emailProp.GetString() is string email)
                claims.Add(new Claim(ClaimTypes.Email, email));
            if (root.TryGetProperty("name", out var nameProp) && nameProp.GetString() is string name)
                claims.Add(new Claim(ClaimTypes.Name, name));
            if (root.TryGetProperty("role", out var roleProp) && roleProp.GetString() is string role)
                claims.Add(new Claim(ClaimTypes.Role, role));
            if (root.TryGetProperty("idSede", out var sedeProp))
                claims.Add(new Claim("idSede", sedeProp.GetRawText()));

            var identity = new ClaimsIdentity(claims, "Bearer");
            return new ClaimsPrincipal(identity);
        }
        catch
        {
            return null;
        }
    }

    private string ComputeSignature(string signingInput) =>
        Base64UrlEncode(ComputeSignatureBytes(signingInput));

    private byte[] ComputeSignatureBytes(string signingInput)
    {
        using var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(_key));
        return hmac.ComputeHash(Encoding.UTF8.GetBytes(signingInput));
    }

    private static string Base64UrlEncode(byte[] bytes) =>
        Convert.ToBase64String(bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');

    private static byte[] Base64UrlDecode(string input)
    {
        var padded = input.Replace('-', '+').Replace('_', '/');
        switch (padded.Length % 4)
        {
            case 2: padded += "=="; break;
            case 3: padded += "="; break;
        }
        return Convert.FromBase64String(padded);
    }
}
