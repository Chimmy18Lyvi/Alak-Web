using System;
using System.Collections.Generic;

namespace AlakWeb.Api.Models;

public partial class Mascotum
{
    public uint IdMascota { get; set; }

    public uint IdUsuario { get; set; }

    public string Nombre { get; set; } = null!;

    public string Especie { get; set; } = null!;

    public string? Sexo { get; set; }

    public decimal PesoKg { get; set; }

    public ushort EdadAproxMeses { get; set; }

    public virtual ICollection<Citum> Cita { get; set; } = new List<Citum>();

    public virtual Usuario IdUsuarioNavigation { get; set; } = null!;
}
