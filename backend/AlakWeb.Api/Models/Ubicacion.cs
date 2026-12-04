using System;
using System.Collections.Generic;

namespace AlakWeb.Api.Models;

public partial class Ubicacion
{
    public uint IdUbicacion { get; set; }

    public uint IdCampana { get; set; }

    public uint IdMunicipio { get; set; }

    public string NombreLugar { get; set; } = null!;

    public string Direccion { get; set; } = null!;

    public string? Referencias { get; set; }

    public decimal? Latitud { get; set; }

    public decimal? Longitud { get; set; }

    public virtual CampanaSalud IdCampanaNavigation { get; set; } = null!;

    public virtual Municipio IdMunicipioNavigation { get; set; } = null!;
}
