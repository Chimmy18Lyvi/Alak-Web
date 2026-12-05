using AlakWeb.Api.Models;
using AlakWeb.Api.Security;
using AlakWeb.Api.Services;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// 1. Conexión a MySQL 8.4 con Pomelo
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
builder.Services.AddDbContext<AlakDbContext>(options =>
    options.UseMySql(connectionString, ServerVersion.AutoDetect(connectionString)));

// 2. Autenticación JWT Bearer y servicios de seguridad / almacenamiento
builder.Services.AddSingleton<JwtTokenService>();
builder.Services.AddSingleton<BlobStorageService>();
builder.Services.AddScoped<PasswordHasher<Usuario>>();
builder.Services.AddAuthentication("Bearer")
    .AddScheme<AuthenticationSchemeOptions, JwtBearerHandler>("Bearer", _ => { });
builder.Services.AddAuthorization();

// 3. Configurar CORS dinámico desde configuración (permite localhost:4200 por defecto y orígenes de producción)
var allowedOrigins = (builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? Array.Empty<string>())
    .Where(origin => !string.IsNullOrWhiteSpace(origin))
    .Select(origin => origin.Trim().TrimEnd('/'))
    .ToArray();

if (allowedOrigins.Length == 0)
{
    allowedOrigins = ["http://localhost:4200"];
}

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAngular", policy =>
        policy.WithOrigins(allowedOrigins)
              .AllowAnyHeader()
              .AllowAnyMethod());
});

builder.Services.AddControllers()
    .AddJsonOptions(options =>
        options.JsonSerializerOptions.ReferenceHandler = System.Text.Json.Serialization.ReferenceHandler.IgnoreCycles);
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

// Garantiza que exista un único usuario administrador en la base de datos (sin exponer creación por API)
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AlakDbContext>();
    var hasher = scope.ServiceProvider.GetRequiredService<PasswordHasher<Usuario>>();

    if (!await db.Usuarios.AnyAsync(u => u.Rol == "ADMINISTRADOR_GENERAL"))
    {
        var admin = new Usuario
        {
            Nombre = "Admin General",
            Correo = "admin@alak.mx",
            Rol = "ADMINISTRADOR_GENERAL",
            Activo = true,
            AceptaPolitica = true,
            CorreoConfirmado = true,
            FechaRegistro = DateTime.Now
        };
        admin.ContrasenaHash = hasher.HashPassword(admin, "AlakAdmin2026!");
        db.Usuarios.Add(admin);
        await db.SaveChangesAsync();
    }

    if (!await db.Usuarios.AnyAsync(u => u.Rol == "REPRESENTANTE_DE_SEDE"))
    {
        var primeraSede = await db.Sedes.OrderBy(s => s.IdSede).FirstOrDefaultAsync();
        if (primeraSede != null)
        {
            var sedeUser = new Usuario
            {
                IdSede = primeraSede.IdSede,
                Nombre = "Representante " + primeraSede.Denominacion,
                Correo = "sede@alak.mx",
                Rol = "REPRESENTANTE_DE_SEDE",
                Activo = true,
                AceptaPolitica = true,
                CorreoConfirmado = true,
                FechaRegistro = DateTime.Now
            };
            sedeUser.ContrasenaHash = hasher.HashPassword(sedeUser, "AlakSede2026!");
            db.Usuarios.Add(sedeUser);
            await db.SaveChangesAsync();
        }
    }
}

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors("AllowAngular");
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();