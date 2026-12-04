using System;
using System.Collections.Generic;

namespace AlakWeb.Api.Models;

public partial class Usuario
{
    public uint IdUsuario { get; set; }

    public uint? IdSede { get; set; }

    public string Nombre { get; set; } = null!;

    public string Correo { get; set; } = null!;

    public string ContrasenaHash { get; set; } = null!;

    public string Rol { get; set; } = null!;

    public bool? Activo { get; set; }

    public bool AceptaPolitica { get; set; }

    public bool CorreoConfirmado { get; set; }

    public DateTime FechaRegistro { get; set; }

    public virtual ICollection<Citum> Cita { get; set; } = new List<Citum>();

    public virtual Sede? IdSedeNavigation { get; set; }

    public virtual ICollection<Mascotum> Mascota { get; set; } = new List<Mascotum>();

    public virtual ICollection<Notificacion> Notificacions { get; set; } = new List<Notificacion>();

    public virtual ICollection<RegistroModeracion> RegistroModeracions { get; set; } = new List<RegistroModeracion>();

    public virtual ICollection<ReporteCampana> ReporteCampanas { get; set; } = new List<ReporteCampana>();

    public virtual ICollection<SuscripcionMunicipio> SuscripcionMunicipios { get; set; } = new List<SuscripcionMunicipio>();
}
