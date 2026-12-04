using System;
using System.Collections.Generic;

namespace AlakWeb.Api.Models;

public partial class RequisitosPrequirurgico
{
    public uint IdRequisitos { get; set; }

    public uint IdCampana { get; set; }

    public byte EdadMinimaMeses { get; set; }

    public decimal PesoMinimoKg { get; set; }

    public byte AyunoSolidosHoras { get; set; }

    public byte AyunoLiquidosHoras { get; set; }

    public string? CondicionHigiene { get; set; }

    public string? RestriccionGestacion { get; set; }

    public string? MedidasTraslado { get; set; }

    public virtual CampanaSalud IdCampanaNavigation { get; set; } = null!;
}
