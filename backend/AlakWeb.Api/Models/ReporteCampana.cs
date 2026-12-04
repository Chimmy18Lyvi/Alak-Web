using System;

namespace AlakWeb.Api.Models;

public partial class ReporteCampana
{
    public uint IdReporte { get; set; }

    public uint IdCampana { get; set; }

    public uint? IdUsuario { get; set; }

    public string Autor { get; set; } = "Usuario anónimo";

    public string Tipo { get; set; } = null!;

    public string Descripcion { get; set; } = null!;

    public DateTime Fecha { get; set; }

    public virtual CampanaSalud IdCampanaNavigation { get; set; } = null!;

    public virtual Usuario? IdUsuarioNavigation { get; set; }
}
