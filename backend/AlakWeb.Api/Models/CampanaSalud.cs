using System;
using System.Collections.Generic;

namespace AlakWeb.Api.Models;

public partial class CampanaSalud
{
    public uint IdCampana { get; set; }

    public uint IdSede { get; set; }

    public string Titulo { get; set; } = null!;

    public string? Descripcion { get; set; }

    public DateOnly FechaInicio { get; set; }

    public DateOnly FechaFin { get; set; }

    public TimeOnly HoraApertura { get; set; }

    public TimeOnly HoraCierre { get; set; }

    public bool? EsGratuita { get; set; }

    public decimal CuotaRecuperacion { get; set; }

    public bool? HabilitaCitas { get; set; }

    public uint CupoMaximo { get; set; }

    public uint CupoDisponible { get; set; }

    public string Estado { get; set; } = null!;

    public bool VisiblePublico { get; set; } = true;

    public DateTime FechaPublicacion { get; set; }

    public virtual ICollection<CampanaServicio> CampanaServicios { get; set; } = new List<CampanaServicio>();

    public virtual ICollection<Citum> Cita { get; set; } = new List<Citum>();

    public virtual Sede IdSedeNavigation { get; set; } = null!;

    public virtual ICollection<Notificacion> Notificacions { get; set; } = new List<Notificacion>();

    public virtual ICollection<RegistroModeracion> RegistroModeracions { get; set; } = new List<RegistroModeracion>();

    public virtual ICollection<ReporteCampana> ReporteCampanas { get; set; } = new List<ReporteCampana>();

    public virtual RequisitosPrequirurgico? RequisitosPrequirurgico { get; set; }

    public virtual Ubicacion? Ubicacion { get; set; }
}
