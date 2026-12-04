# Guía de Despliegue en Microsoft Azure — Alak-Web

Esta guía detalla las opciones de servicios en **Microsoft Azure**, la comparativa de costos para **1 mes de vida** (proyecto escolar) y los pasos exactos de configuración tanto en Azure como en el código local de **Alak-Web** (**Angular 19** + **.NET 8** + **MySQL 8.4** + **almacenamiento de archivos**).

---

## 1. Arquitectura recomendada en Azure

```mermaid
flowchart LR
    U["Usuario (Navegador)"] --> SWA["Azure Static Web Apps\n(Frontend Angular 19)"]
    SWA -->|HTTPS / REST + JWT| API["Azure App Service (.NET 8)\no Container Apps"]
    API -->|Pomelo EF Core + SSL| DB["Azure Database for MySQL\nFlexible Server (MySQL 8.4)"]
    API -->|Azure.Storage.Blobs| BLOB["Azure Blob Storage\n(Archivos / Imágenes / PDFs)"]
```

---

## 2. Opciones en Azure y Comparativa de Costos (1 Mes de Vida)

> **Tip clave para proyecto escolar:** Regístrate en **[Azure for Students](https://azure.microsoft.com/free/students/)** con tu correo institucional/universitario. Te otorga **\$100 USD de crédito anual** (sin pedir tarjeta de crédito en el registro directo) más acceso a la capa **Free / 12 meses gratis**.

### 2.1. Opciones por capa

| Capa | Opción recomendada (Free Tier) | Alternativas en Azure | Diferencias clave |
| :--- | :--- | :--- | :--- |
| **Frontend**<br>(Angular 19 SPA) | **Azure Static Web Apps (Free)**<br>— **\$0/mes** permanente | • **Azure Storage Static Website** (sin CDN/routing SPA nativo sin pagar Front Door ~\$35/mes).<br>• Servirlo dentro del mismo App Service del backend (gasta cuota CPU/disco). | Static Web Apps da **100 GB/mes** de tráfico, SSL gratis y CI/CD directo desde GitHub. |
| **Backend**<br>(.NET 8 Web API) | **Azure App Service — Plan Free `F1`**<br>— **\$0/mes** permanente | • **Azure Container Apps (Consumption):** \$0 dentro de cuota mensual gratis (180,000 vCPU-s, 360,000 GiB-s, 2M reqs) con `minReplicas: 0` (requiere `Dockerfile`).<br>• **App Service Basic `B1`:** ~**\$13.14 USD/mes** (Linux) — *Always On*, sin cold start ni límite de 60 min CPU/día. | `F1` tiene límite de **60 min de CPU/día**, 1 GB RAM, 1 GB disco y se duerme sin tráfico (*cold start* de unos segundos). Ideal para demos escolares; para presentación final sin pausas puedes subir temporalmente a `B1` usando tus \$100 de crédito. |
| **Base de Datos**<br>(MySQL 8.4) | **Azure Database for MySQL - Flexible Server (`Standard_B1ms`)**<br>— **\$0 los primeros 12 meses** | • **VM `B1s` Linux con MySQL manual:** \$0 en Free Tier 12 meses (750 h/mes) o ~\$7.59/mes + disco; requiere administración manual.<br>• **Flexible Server `B1s` (sin Free Tier):** ~\$6.20/mes + almacenamiento. | `Standard_B1ms` (1 vCore, 2 GiB RAM) incluye **750 h/mes** (24/7 todo el mes) + **32 GB** de almacenamiento + **32 GB** de respaldos gratis por 12 meses. |
| **Archivos**<br>(Nueva feature) | **Azure Blob Storage (`Standard LRS`, Hot tier)**<br>— **\$0 los primeros 12 meses** | • **Disco local de App Service:** **NO recomendado** (se borra al redesplegar/reiniciar y en `F1` solo hay 1 GB total).<br>• **Azure Files:** Más caro y pensado para montar discos SMB. | Incluye **5 GB gratis por 12 meses**. Fuera de Free Tier cuesta ~**\$0.018–\$0.021 USD por GB/mes** + centavos por operaciones. |

---

### 2.2. Costo Total Estimado para 1 Mes

| Escenario | Frontend | Backend | MySQL 8.4 | Blob Storage (1–5 GB) | **Total 1 Mes** |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **A. Con Azure for Students / Free Tier** *(Recomendado)* | \$0.00 | \$0.00 (`F1`) | \$0.00 (`B1ms` 750h) | \$0.00 (5 GB free) | **\$0.00 USD** |
| **B. Sin Free Tier (Pay-As-You-Go) + `F1`** | \$0.00 | \$0.00 (`F1`) | ~\$12.41 + disco (~\$3–4) | ~\$0.05 – \$0.20 | **~\$15.50 – \$17.00 USD** |
| **C. Entrega final sin Cold Start (`B1` Always-On, sin Free Tier)** | \$0.00 | ~\$13.14 (`B1`) | ~\$12.41 + disco (~\$3–4) | ~\$0.05 – \$0.20 | **~\$28.50 – \$30.50 USD** |

> **Nota sobre ahorro en MySQL (Escenario B/C):** En *MySQL Flexible Server* puedes **Detener (Stop)** la base de datos cuando no estés trabajando ni presentando, y encenderla solo en clase/pruebas; así solo pagas las horas que esté encendida. Además, en los escenarios B y C el costo queda totalmente cubierto si usas los **\$100 USD** de *Azure for Students*.

---

## 3. Paso a Paso: Configuración de Recursos en Azure

Puedes hacerlo desde el **Portal de Azure** (`portal.azure.com`) o con **Azure CLI** (`az`). Aquí tienes la guía detallada en Portal (y los puntos exactos a cuidar).

### Paso 3.1. Crear el Grupo de Recursos
1. Entra a [portal.azure.com](https://portal.azure.com) e inicia sesión con tu cuenta **Azure for Students**.
2. Busca **Resource groups** → **+ Create**.
3. Nombre: `rg-alakweb-prod`.
4. Región: elige una cercana donde haya disponibilidad de Free Tier, por ejemplo **`East US`** o **`Central US`** (procura crear **todos** tus recursos en la misma región para evitar latencia y cobros de tráfico entre regiones).
5. Haz clic en **Review + create** → **Create**.

---

### Paso 3.2. Crear Azure Database for MySQL - Flexible Server (MySQL 8.4)
1. En el portal, busca **Azure Database for MySQL flexible servers** → **+ Create**.
2. Selecciona:
   * **Resource group:** `rg-alakweb-prod`
   * **Server name:** `alakweb-mysql-server` *(debe ser único globalmente)*
   * **Region:** la misma (`East US` o `Central US`)
   * **MySQL version:** **`8.4`** *(coincide con tu dump `alak_gdl_db.sql`)*
   * **Workload type:** **For Development or Hobby projects** (o clic en *Configure server*):
     * **Compute tier:** `Burstable` → **`Standard_B1ms`** *(1 vCore, 2 GiB RAM — elegible para 12 meses gratis)*
     * **Storage:** `32 GiB` (o menos si no requieres tanto; hasta 32 GiB entra en el free tier)
     * **High Availability:** Desactivado
3. Configura **Admin username** (ej. `alakadmin`) y **Password** segura.
4. En la pestaña **Networking**:
   * **Connectivity method:** `Public access (allowed IP addresses)`
   * Marca **Allow public access from any Azure service within Azure to this server** *(indispensable para que tu App Service pueda conectarse)*.
   * Haz clic en **+ Add current client IP address** para poder conectarte desde tu PC e importar el archivo `.sql`.
5. Crea el servidor (tarda ~3–5 minutos).

#### Importar tu base de datos local (`database/alak_gdl_db.sql`)
Desde tu máquina local (con el cliente `mysql` o MySQL Workbench):
```bash
mysql -h alakweb-mysql-server.mysql.database.azure.com -u alakadmin -p --ssl-mode=REQUIRED < database/alak_gdl_db.sql
```
*(Si usas MySQL Workbench, crea una conexión hacia `alakweb-mysql-server.mysql.database.azure.com`, puerto `3306`, SSL en `Require`, y ejecuta el script `database/alak_gdl_db.sql`.)*

---

### Paso 3.3. Crear Azure Storage Account y Blob Container (para subir archivos)
1. En el portal, busca **Storage accounts** → **+ Create**.
2. Configura:
   * **Resource group:** `rg-alakweb-prod`
   * **Storage account name:** `alakwebfiles2026` *(solo minúsculas y números, 3–24 caracteres, único globalmente)*
   * **Region:** misma región (`East US` / `Central US`)
   * **Performance:** `Standard`
   * **Redundancy:** **`Locally-redundant storage (LRS)`** *(la más barata y cubierta por el free tier de 5 GB)*
3. En la pestaña **Advanced**:
   * **Access tier:** `Hot`
   * Deja desmarcada la opción *Allow enabling anonymous access on individual containers* (mantendremos el contenedor privado y el backend de .NET gestionará las subidas/descargas de forma segura).
4. Crea la cuenta de almacenamiento.
5. Una vez creada, entra al recurso:
   * Ve a **Data storage** → **Containers** → **+ Container**.
   * Nombre: `alak-archivos` | **Public access level:** `Private (no anonymous access)`.
   * Ve a **Security + networking** → **Access keys** y copia el **`Connection string`** de `key1` (lo usarás en el backend).

---

### Paso 3.4. Crear Azure App Service para el Backend (.NET 8)
1. Busca **App Services** → **+ Create** → **Web App**.
2. Configura:
   * **Resource group:** `rg-alakweb-prod`
   * **Name:** `alakweb-api` *(tu URL será `https://alakweb-api.azurewebsites.net`)*
   * **Publish:** `Code`
   * **Runtime stack:** **`.NET 8 (LTS)`**
   * **Operating System:** **`Linux`** *(nota: si en la región elegida no aparece el plan `Free F1` para Linux, cambia el OS a `Windows` o elige `East US` / `Central US`)*
   * **Pricing Plan:** Haz clic en **Explore pricing plans** y selecciona **`Free F1`** (**\$0/mes**).
3. Crea el Web App.
4. Una vez creado, ve a **Settings** → **Environment variables** → **App settings** y agrega las siguientes variables (usando doble guion bajo `__` para representar niveles de JSON en Linux):

| Name | Value |
| :--- | :--- |
| `ConnectionStrings__DefaultConnection` | `Server=alakweb-mysql-server.mysql.database.azure.com;Port=3306;Database=alak_gdl_db;User=alakadmin;Password=TU_PASSWORD;SslMode=Required;` |
| `Jwt__Key` | *(una clave secreta larga nueva de 32+ caracteres)* |
| `Jwt__Issuer` | `AlakWeb.Api` |
| `Jwt__Audience` | `AlakWeb.Frontend` |
| `Jwt__ExpirationMinutes` | `480` |
| `AzureStorage__ConnectionString` | *(el Connection string copiado de tu Storage Account)* |
| `AzureStorage__ContainerName` | `alak-archivos` |
| `Cors__AllowedOrigins__0` | `https://<TU-APP>.azurestaticapps.net` *(lo actualizarás tras crear Static Web Apps)* |
| `Cors__AllowedOrigins__1` | `http://localhost:4200` |

5. Haz clic en **Apply** / **Save** para que se guarden.

---

### Paso 3.5. Crear Azure Static Web Apps para el Frontend (Angular 19)
1. Asegúrate de tener tu proyecto subido a **GitHub**.
2. En el portal, busca **Static Web Apps** → **+ Create**.
3. Configura:
   * **Resource group:** `rg-alakweb-prod`
   * **Name:** `alakweb-frontend`
   * **Plan type:** **`Free`**
   * **Deployment details:** **GitHub** → Inicia sesión y selecciona tu repositorio y rama (`main`).
   * **Build Presets:** `Angular` (o `Custom`):
     * **App location:** `frontend`
     * **Api location:** *(déjalo vacío)*
     * **Output location:** **`dist/alak-frontend/browser`** *(importante: Angular 19 genera la salida dentro de `/browser`)*
4. Crea el recurso. Azure generará automáticamente un archivo de **GitHub Actions** en `.github/workflows/` dentro de tu repositorio.
5. Copia la URL asignada (ej. `https://jolly-ocean-12345.azurestaticapps.net`) y agrégala en `Cors__AllowedOrigins__0` dentro de tu **App Service** (`alakweb-api`).

---

## 4. Paso a Paso: Cambios en tu Aplicación Local (`Alak-Web`)

### 4.1. Preparar el Backend (`backend/AlakWeb.Api`)

#### 1) Instalar paquete oficial de Azure Blob Storage
En la carpeta `backend/AlakWeb.Api`:
```bash
dotnet add package Azure.Storage.Blobs
```

#### 2) Configurar `appsettings.json` (solo valores base/desarrollo, sin secretos reales de producción)
En `backend/AlakWeb.Api/appsettings.json`, agrega las secciones de `Cors` y `AzureStorage` para desarrollo local:
```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=127.0.0.1;Port=3306;Database=alak_gdl_db;User=root;Password=;"
  },
  "Jwt": {
    "Key": "AlakGdl_SuperSecretKey_2026_Min32BytesLong!!",
    "Issuer": "AlakWeb.Api",
    "Audience": "AlakWeb.Frontend",
    "ExpirationMinutes": 480
  },
  "Cors": {
    "AllowedOrigins": [
      "http://localhost:4200"
    ]
  },
  "AzureStorage": {
    "ConnectionString": "",
    "ContainerName": "alak-archivos"
  },
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning"
    }
  },
  "AllowedHosts": "*"
}
```
> **Tip para probar Azure Blob Storage desde tu PC local:** usa `dotnet user-secrets init` y `dotnet user-secrets set "AzureStorage:ConnectionString" "<tu-connection-string>"` dentro de `backend/AlakWeb.Api`, así pruebas contra Azure Blob sin guardar la clave en Git.

#### 3) Crear el servicio para subir, descargar y eliminar archivos en Azure Blob
Crea `backend/AlakWeb.Api/Services/BlobStorageService.cs`:
```csharp
using Azure.Storage.Blobs;
using Azure.Storage.Blobs.Models;

namespace AlakWeb.Api.Services;

public class BlobStorageService
{
    private readonly BlobContainerClient? _containerClient;

    public BlobStorageService(IConfiguration configuration)
    {
        var connectionString = configuration["AzureStorage:ConnectionString"];
        var containerName = configuration["AzureStorage:ContainerName"] ?? "alak-archivos";

        if (!string.IsNullOrWhiteSpace(connectionString))
        {
            var blobServiceClient = new BlobServiceClient(connectionString);
            _containerClient = blobServiceClient.GetBlobContainerClient(containerName);
        }
    }

    public async Task<string> SubirArchivoAsync(IFormFile archivo, string carpeta = "documentos")
    {
        if (_containerClient is null)
            throw new InvalidOperationException("AzureStorage:ConnectionString no está configurado.");

        await _containerClient.CreateIfNotExistsAsync(PublicAccessType.None);

        var extension = Path.GetExtension(archivo.FileName);
        var blobName = $"{carpeta}/{Guid.NewGuid():N}{extension}";
        var blobClient = _containerClient.GetBlobClient(blobName);

        var headers = new BlobHttpHeaders { ContentType = archivo.ContentType };

        await using var stream = archivo.OpenReadStream();
        await blobClient.UploadAsync(stream, new BlobUploadOptions { HttpHeaders = headers });

        return blobName; // Guarda este identificador en MySQL
    }

    public async Task<(Stream Contenido, string ContentType)?> DescargarArchivoAsync(string blobName)
    {
        if (_containerClient is null)
            throw new InvalidOperationException("AzureStorage:ConnectionString no está configurado.");

        var blobClient = _containerClient.GetBlobClient(blobName);
        if (!await blobClient.ExistsAsync())
            return null;

        var download = await blobClient.DownloadStreamingAsync();
        return (download.Value.Content, download.Value.Details.ContentType);
    }

    public async Task EliminarArchivoAsync(string blobName)
    {
        if (_containerClient is null) return;
        var blobClient = _containerClient.GetBlobClient(blobName);
        await blobClient.DeleteIfExistsAsync();
    }
}
```

#### 4) Crear el controlador para archivos (`Controllers/ArchivosController.cs`)
```csharp
using AlakWeb.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AlakWeb.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ArchivosController : ControllerBase
{
    private readonly BlobStorageService _blobService;
    private static readonly string[] ExtensionesPermitidas = [".pdf", ".png", ".jpg", ".jpeg", ".webp"];
    private const long MaxBytes = 5 * 1024 * 1024; // 5 MB

    public ArchivosController(BlobStorageService blobService)
    {
        _blobService = blobService;
    }

    [Authorize]
    [HttpPost("subir")]
    public async Task<IActionResult> Subir(IFormFile archivo)
    {
        if (archivo is null || archivo.Length == 0)
            return BadRequest(new { message = "Archivo vacío." });

        if (archivo.Length > MaxBytes)
            return BadRequest(new { message = "El archivo supera el límite de 5 MB." });

        var ext = Path.GetExtension(archivo.FileName).ToLowerInvariant();
        if (!ExtensionesPermitidas.Contains(ext))
            return BadRequest(new { message = "Formato no permitido." });

        var blobName = await _blobService.SubirArchivoAsync(archivo);
        return Ok(new { blobName });
    }

    [HttpGet("descargar")]
    public async Task<IActionResult> Descargar([FromQuery] string blobName)
    {
        var resultado = await _blobService.DescargarArchivoAsync(blobName);
        if (resultado is null)
            return NotFound();

        return File(resultado.Value.Contenido, resultado.Value.ContentType);
    }
}
```

#### 5) Actualizar `Program.cs` (CORS dinámico + registro de `BlobStorageService`)
En `backend/AlakWeb.Api/Program.cs`:
1. Registra el servicio de blobs antes de `builder.Build()`:
```csharp
builder.Services.AddSingleton<BlobStorageService>();
```
2. Reemplaza el bloque de `AddCors` actual (que tiene `http://localhost:4200` fijo) por:
```csharp
var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
                     ?? ["http://localhost:4200"];

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAngular", policy =>
        policy.WithOrigins(allowedOrigins)
              .AllowAnyHeader()
              .AllowAnyMethod());
});
```
3. *(Opcional en `Program.cs`)*: Si quieres evitar problemas cuando MySQL tarde un par de segundos en responder al arranque en frío, envuelve el bloque de seeding inicial en un `try/catch` o asegúrate de haber importado `alak_gdl_db.sql` **antes** del primer despliegue.

---

### 4.2. Preparar el Frontend (`frontend/`)

Actualmente tu Angular tiene la URL `http://localhost:5164` escrita directamente en **5 archivos**:
* `frontend/src/app/core/services/auth.service.ts`
* `frontend/src/app/core/services/sedes.service.ts`
* `frontend/src/app/core/services/campaigns.service.ts`
* `frontend/src/app/core/services/moderation.service.ts`
* `frontend/src/app/core/interceptors/auth.interceptor.ts`

#### 1) Crear archivos de entorno
Crea `frontend/src/environments/environment.ts` (desarrollo):
```typescript
export const environment = {
  production: false,
  apiBaseUrl: 'http://localhost:5164/api'
};
```
Crea `frontend/src/environments/environment.prod.ts` (producción en Azure):
```typescript
export const environment = {
  production: true,
  apiBaseUrl: 'https://alakweb-api.azurewebsites.net/api'
};
```

#### 2) Configurar `fileReplacements` en `frontend/angular.json`
Dentro de `projects.alak-frontend.architect.build.configurations.production` en `frontend/angular.json`, agrega `fileReplacements`:
```json
"production": {
  "fileReplacements": [
    {
      "replace": "src/environments/environment.ts",
      "with": "src/environments/environment.prod.ts"
    }
  ],
  "budgets": [
    ...
  ],
  "outputHashing": "all"
}
```

#### 3) Actualizar los 5 archivos de Angular para usar `environment.apiBaseUrl`
* En `auth.service.ts`: `private readonly apiUrl = `${environment.apiBaseUrl}/Auth`;`
* En `sedes.service.ts`: `private readonly apiUrl = `${environment.apiBaseUrl}/Sedes`;`
* En `campaigns.service.ts`: `private readonly apiUrl = environment.apiBaseUrl;`
* En `moderation.service.ts`: `private readonly apiUrl = `${environment.apiBaseUrl}/Moderacion`;`
* En `auth.interceptor.ts`:
  ```typescript
  if (token && req.url.startsWith(environment.apiBaseUrl)) { ... }
  ```

#### 4) Configurar fallback SPA para Azure Static Web Apps
Sin este archivo, si un usuario recarga la página en `/admin` o `/sede`, Azure devolverá `404 Not Found`.
Como `frontend/angular.json` copia automáticamente todo el contenido de `frontend/public/`, crea `frontend/public/staticwebapp.config.json`:
```json
{
  "navigationFallback": {
    "rewrite": "/index.html",
    "exclude": [
      "/images/*.{png,jpg,gif,ico,svg}",
      "/*.{css,scss,js,json,ico,png,jpg,svg}"
    ]
  }
}
```

#### 5) Ejemplo de servicio en Angular para subir archivos
```typescript
subirArchivo(file: File) {
  const formData = new FormData();
  formData.append('archivo', file);
  return this.http.post<{ blobName: string }>(
    `${environment.apiBaseUrl}/Archivos/subir`,
    formData
  );
}
```

---

## 5. Despliegue, Verificación y Limpieza Final

### 5.1. Desplegar el Backend (.NET 8) a App Service
Opción rápida desde terminal con **Azure CLI**:
```bash
# 1. Compilar para producción
cd backend/AlakWeb.Api
dotnet publish -c Release -o ./publish

# 2. Comprimir contenido de publish/
cd publish
zip -r ../publish.zip .
cd ..

# 3. Subir a Azure App Service
az login
az webapp deploy --resource-group rg-alakweb-prod --name alakweb-api --src-path publish.zip --type zip
```
*(Alternativa visual: instala la extensión **Azure App Service** en VS Code, clic derecho en `AlakWeb.Api` → **Deploy to Web App**.)*

### 5.2. Desplegar el Frontend (Angular)
1. Haz `git add .`, `git commit` y `git push` a tu rama `main` en GitHub.
2. El workflow de **GitHub Actions** creado por Azure Static Web Apps compilará automáticamente `npm run build` y publicará `dist/alak-frontend/browser`.

### 5.3. Checklist de verificación final
1. **API viva:** Abre `https://alakweb-api.azurewebsites.net/api/...` (el primer arranque tras inactividad puede tardar 10–25 s en plan `F1`).
2. **Logs del backend:** Si hay error 500, revisa en Portal → `alakweb-api` → **Monitoring** → **Log stream**.
3. **Frontend + CORS:** Abre tu URL `*.azurestaticapps.net`, inicia sesión (`admin@alak.mx` / `sede@alak.mx` generados por el seeding) y verifica en DevTools que no haya errores de CORS ni 404 al recargar rutas.
4. **Subida de archivos:** Sube un archivo desde el frontend, verifica el retorno `{ "blobName": "..." }` y comprueba que aparezca dentro de tu contenedor `alak-archivos` en el Portal de Azure.

### 5.4. Al terminar tu proyecto (después de 1 mes) — Evitar cobros futuros
Cuando termines la materia y ya no necesites la app en línea:
1. Entra al Portal de Azure → **Resource groups** → **`rg-alakweb-prod`**.
2. Haz clic en **Delete resource group** (o por CLI: `az group delete --name rg-alakweb-prod --yes`).
3. Esto elimina **todos** los recursos (App Service, MySQL, Storage y Static Web App) de una sola vez y garantiza **\$0.00 de cobros futuros**.
