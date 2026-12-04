using System;
using System.Collections.Generic;

namespace AlakWeb.Api.Models;

public partial class SuscripcionMunicipio
{
    public uint IdUsuario { get; set; }

    public uint IdMunicipio { get; set; }

    public DateTime FechaAlta { get; set; }

    public virtual Municipio IdMunicipioNavigation { get; set; } = null!;

    public virtual Usuario IdUsuarioNavigation { get; set; } = null!;
}
