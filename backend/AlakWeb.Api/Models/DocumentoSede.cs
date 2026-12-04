using System;
using System.Collections.Generic;

namespace AlakWeb.Api.Models;

public partial class DocumentoSede
{
    public uint IdDocumento { get; set; }

    public uint IdSede { get; set; }

    public string Tipo { get; set; } = null!;

    public string NombreArchivo { get; set; } = null!;

    public string Formato { get; set; } = null!;

    public uint TamanoBytes { get; set; }

    public string RutaAlmacenamiento { get; set; } = null!;

    public DateTime FechaCarga { get; set; }

    public virtual Sede IdSedeNavigation { get; set; } = null!;
}
