using System;
using System.Collections.Generic;

namespace AlakWeb.Api.Models;

public partial class CampanaServicio
{
    public uint IdCampana { get; set; }

    public string Servicio { get; set; } = null!;

    public virtual CampanaSalud IdCampanaNavigation { get; set; } = null!;
}
