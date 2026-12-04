using System;
using System.Collections.Generic;

namespace AlakWeb.Api.Models;

public partial class Citum
{
    public string Folio { get; set; } = null!;

    public uint IdUsuario { get; set; }

    public uint IdCampana { get; set; }

    public uint IdMascota { get; set; }

    public DateTime FechaReserva { get; set; }

    public string Estado { get; set; } = null!;

    public bool AceptaCompromisoAyuno { get; set; }

    public string? HorarioSlot { get; set; }

    public virtual CampanaSalud IdCampanaNavigation { get; set; } = null!;

    public virtual Mascotum IdMascotaNavigation { get; set; } = null!;

    public virtual Usuario IdUsuarioNavigation { get; set; } = null!;
}
