using System;
using System.Collections.Generic;

namespace AlakWeb.Api.Models;

public partial class Sede
{
    public uint IdSede { get; set; }

    public uint IdMunicipio { get; set; }

    public string Denominacion { get; set; } = null!;

    public string TipoSede { get; set; } = null!;

    public string Telefono { get; set; } = null!;

    public string CorreoOficial { get; set; } = null!;

    public string? CedulaProfesional { get; set; }

    public string? NombramientoOficial { get; set; }

    public string? AvisoFuncionamiento { get; set; }

    public string? DependenciaMunicipal { get; set; }

    public string Estado { get; set; } = null!;

    public string? MotivoRechazo { get; set; }

    public DateTime FechaSolicitud { get; set; }

    public DateTime? FechaVerificacion { get; set; }

    public virtual ICollection<CampanaSalud> CampanaSaluds { get; set; } = new List<CampanaSalud>();

    public virtual ICollection<DocumentoSede> DocumentoSedes { get; set; } = new List<DocumentoSede>();

    public virtual Municipio IdMunicipioNavigation { get; set; } = null!;

    public virtual ICollection<RegistroModeracion> RegistroModeracions { get; set; } = new List<RegistroModeracion>();

    public virtual ICollection<Usuario> Usuarios { get; set; } = new List<Usuario>();
}
