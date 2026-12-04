using System;
using System.Collections.Generic;

namespace AlakWeb.Api.Models;

public partial class RegistroModeracion
{
    public uint IdRegistro { get; set; }

    public uint IdUsuario { get; set; }

    public uint? IdSede { get; set; }

    public uint? IdCampana { get; set; }

    public string Accion { get; set; } = null!;

    public string? Justificacion { get; set; }

    public DateTime Fecha { get; set; }

    public virtual CampanaSalud? IdCampanaNavigation { get; set; }

    public virtual Sede? IdSedeNavigation { get; set; }

    public virtual Usuario IdUsuarioNavigation { get; set; } = null!;
}
