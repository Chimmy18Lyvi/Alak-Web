using System;
using System.Collections.Generic;

namespace AlakWeb.Api.Models;

public partial class Municipio
{
    public uint IdMunicipio { get; set; }

    public string Nombre { get; set; } = null!;

    public bool? Estado { get; set; }

    public virtual ICollection<Sede> Sedes { get; set; } = new List<Sede>();

    public virtual ICollection<SuscripcionMunicipio> SuscripcionMunicipios { get; set; } = new List<SuscripcionMunicipio>();

    public virtual ICollection<Ubicacion> Ubicacions { get; set; } = new List<Ubicacion>();
}
