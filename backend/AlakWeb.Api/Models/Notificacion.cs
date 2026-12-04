using System;
using System.Collections.Generic;

namespace AlakWeb.Api.Models;

public partial class Notificacion
{
    public uint IdNotificacion { get; set; }

    public uint IdUsuario { get; set; }

    public uint? IdCampana { get; set; }

    public string Tipo { get; set; } = null!;

    public string Asunto { get; set; } = null!;

    public string Mensaje { get; set; } = null!;

    public DateTime? FechaEnvio { get; set; }

    public bool Enviada { get; set; }

    public virtual CampanaSalud? IdCampanaNavigation { get; set; }

    public virtual Usuario IdUsuarioNavigation { get; set; } = null!;
}
