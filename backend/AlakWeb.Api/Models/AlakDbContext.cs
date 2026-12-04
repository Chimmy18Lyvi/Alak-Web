using System;
using System.Collections.Generic;
using Microsoft.EntityFrameworkCore;
using Pomelo.EntityFrameworkCore.MySql.Scaffolding.Internal;

namespace AlakWeb.Api.Models;

public partial class AlakDbContext : DbContext
{
    public AlakDbContext()
    {
    }

    public AlakDbContext(DbContextOptions<AlakDbContext> options)
        : base(options)
    {
    }

    public virtual DbSet<CampanaSalud> CampanaSaluds { get; set; }

    public virtual DbSet<CampanaServicio> CampanaServicios { get; set; }

    public virtual DbSet<Citum> Cita { get; set; }

    public virtual DbSet<DocumentoSede> DocumentoSedes { get; set; }

    public virtual DbSet<Mascotum> Mascota { get; set; }

    public virtual DbSet<Municipio> Municipios { get; set; }

    public virtual DbSet<Notificacion> Notificacions { get; set; }

    public virtual DbSet<RegistroModeracion> RegistroModeracions { get; set; }

    public virtual DbSet<ReporteCampana> ReporteCampanas { get; set; }

    public virtual DbSet<RequisitosPrequirurgico> RequisitosPrequirurgicos { get; set; }

    public virtual DbSet<Sede> Sedes { get; set; }

    public virtual DbSet<SuscripcionMunicipio> SuscripcionMunicipios { get; set; }

    public virtual DbSet<Ubicacion> Ubicacions { get; set; }

    public virtual DbSet<Usuario> Usuarios { get; set; }

    protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder)
#warning To protect potentially sensitive information in your connection string, you should move it out of source code. You can avoid scaffolding the connection string by using the Name= syntax to read it from configuration - see https://go.microsoft.com/fwlink/?linkid=2131148. For more guidance on storing connection strings, see https://go.microsoft.com/fwlink/?LinkId=723263.
        => optionsBuilder.UseMySql("server=127.0.0.1;port=3306;database=alak_gdl_db;user=root", Microsoft.EntityFrameworkCore.ServerVersion.Parse("8.4.3-mysql"));

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder
            .UseCollation("utf8mb4_0900_ai_ci")
            .HasCharSet("utf8mb4");

        modelBuilder.Entity<CampanaSalud>(entity =>
        {
            entity.HasKey(e => e.IdCampana).HasName("PRIMARY");

            entity.ToTable("campana_salud");

            entity.HasIndex(e => new { e.Estado, e.FechaInicio }, "ix_campana_estado_fecha");

            entity.HasIndex(e => e.IdSede, "ix_campana_sede");

            entity.Property(e => e.IdCampana).HasColumnName("id_campana");
            entity.Property(e => e.CuotaRecuperacion)
                .HasPrecision(8, 2)
                .HasColumnName("cuota_recuperacion");
            entity.Property(e => e.CupoDisponible).HasColumnName("cupo_disponible");
            entity.Property(e => e.CupoMaximo).HasColumnName("cupo_maximo");
            entity.Property(e => e.Descripcion)
                .HasColumnType("text")
                .HasColumnName("descripcion");
            entity.Property(e => e.EsGratuita)
                .IsRequired()
                .HasDefaultValueSql("'1'")
                .HasColumnName("es_gratuita");
            entity.Property(e => e.Estado)
                .HasDefaultValueSql("'ACTIVA'")
                .HasColumnType("enum('ACTIVA','CUPO_LLENO','REPORTADA','CANCELADA','CONCLUIDA','SUSPENDIDA','ARCHIVADA')")
                .HasColumnName("estado");
            entity.Property(e => e.VisiblePublico)
                .IsRequired()
                .HasDefaultValueSql("'1'")
                .HasColumnName("visible_publico");
            entity.Property(e => e.FechaFin).HasColumnName("fecha_fin");
            entity.Property(e => e.FechaInicio).HasColumnName("fecha_inicio");
            entity.Property(e => e.FechaPublicacion)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("datetime")
                .HasColumnName("fecha_publicacion");
            entity.Property(e => e.HabilitaCitas)
                .IsRequired()
                .HasDefaultValueSql("'1'")
                .HasColumnName("habilita_citas");
            entity.Property(e => e.HoraApertura)
                .HasColumnType("time")
                .HasColumnName("hora_apertura");
            entity.Property(e => e.HoraCierre)
                .HasColumnType("time")
                .HasColumnName("hora_cierre");
            entity.Property(e => e.IdSede).HasColumnName("id_sede");
            entity.Property(e => e.Titulo)
                .HasMaxLength(200)
                .HasColumnName("titulo");

            entity.HasOne(d => d.IdSedeNavigation).WithMany(p => p.CampanaSaluds)
                .HasForeignKey(d => d.IdSede)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_campana_sede");
        });

        modelBuilder.Entity<CampanaServicio>(entity =>
        {
            entity.HasKey(e => new { e.IdCampana, e.Servicio })
                .HasName("PRIMARY")
                .HasAnnotation("MySql:IndexPrefixLength", new[] { 0, 0 });

            entity.ToTable("campana_servicio");

            entity.Property(e => e.IdCampana).HasColumnName("id_campana");
            entity.Property(e => e.Servicio)
                .HasColumnType("enum('ESTERILIZACION','VACUNACION','VACUNACION_ANTIRRABICA','CONSULTA','DESPARASITACION')")
                .HasColumnName("servicio");

            entity.HasOne(d => d.IdCampanaNavigation).WithMany(p => p.CampanaServicios)
                .HasForeignKey(d => d.IdCampana)
                .HasConstraintName("fk_cservicio_campana");
        });

        modelBuilder.Entity<Citum>(entity =>
        {
            entity.HasKey(e => e.Folio).HasName("PRIMARY");

            entity.ToTable("cita");

            entity.HasIndex(e => new { e.IdCampana, e.Estado }, "ix_cita_campana");

            entity.HasIndex(e => e.IdMascota, "ix_cita_mascota");

            entity.HasIndex(e => e.IdUsuario, "ix_cita_usuario");

            entity.Property(e => e.Folio)
                .HasMaxLength(30)
                .HasColumnName("folio");
            entity.Property(e => e.AceptaCompromisoAyuno).HasColumnName("acepta_compromiso_ayuno");
            entity.Property(e => e.HorarioSlot)
                .HasMaxLength(20)
                .HasColumnName("horario_slot");
            entity.Property(e => e.Estado)
                .HasDefaultValueSql("'CONFIRMADA'")
                .HasColumnType("enum('CONFIRMADA','CANCELADA','ATENDIDA','NO_ASISTIO')")
                .HasColumnName("estado");
            entity.Property(e => e.FechaReserva)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("datetime")
                .HasColumnName("fecha_reserva");
            entity.Property(e => e.IdCampana).HasColumnName("id_campana");
            entity.Property(e => e.IdMascota).HasColumnName("id_mascota");
            entity.Property(e => e.IdUsuario).HasColumnName("id_usuario");

            entity.HasOne(d => d.IdCampanaNavigation).WithMany(p => p.Cita)
                .HasForeignKey(d => d.IdCampana)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_cita_campana");

            entity.HasOne(d => d.IdMascotaNavigation).WithMany(p => p.Cita)
                .HasForeignKey(d => d.IdMascota)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_cita_mascota");

            entity.HasOne(d => d.IdUsuarioNavigation).WithMany(p => p.Cita)
                .HasForeignKey(d => d.IdUsuario)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_cita_usuario");
        });

        modelBuilder.Entity<DocumentoSede>(entity =>
        {
            entity.HasKey(e => e.IdDocumento).HasName("PRIMARY");

            entity.ToTable("documento_sede");

            entity.HasIndex(e => e.IdSede, "ix_documento_sede");

            entity.HasIndex(e => e.RutaAlmacenamiento, "uq_documento_ruta").IsUnique();

            entity.Property(e => e.IdDocumento).HasColumnName("id_documento");
            entity.Property(e => e.FechaCarga)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("datetime")
                .HasColumnName("fecha_carga");
            entity.Property(e => e.Formato)
                .HasColumnType("enum('PDF','JPG','PNG')")
                .HasColumnName("formato");
            entity.Property(e => e.IdSede).HasColumnName("id_sede");
            entity.Property(e => e.NombreArchivo)
                .HasMaxLength(255)
                .HasColumnName("nombre_archivo");
            entity.Property(e => e.RutaAlmacenamiento).HasColumnName("ruta_almacenamiento");
            entity.Property(e => e.TamanoBytes).HasColumnName("tamano_bytes");
            entity.Property(e => e.Tipo)
                .HasColumnType("enum('CEDULA_PROFESIONAL','ACTA_CONSTITUTIVA','AVISO_FUNCIONAMIENTO','NOMBRAMIENTO_OFICIAL','OTRO')")
                .HasColumnName("tipo");

            entity.HasOne(d => d.IdSedeNavigation).WithMany(p => p.DocumentoSedes)
                .HasForeignKey(d => d.IdSede)
                .HasConstraintName("fk_documento_sede");
        });

        modelBuilder.Entity<Mascotum>(entity =>
        {
            entity.HasKey(e => e.IdMascota).HasName("PRIMARY");

            entity.ToTable("mascota");

            entity.HasIndex(e => e.IdUsuario, "ix_mascota_usuario");

            entity.Property(e => e.IdMascota).HasColumnName("id_mascota");
            entity.Property(e => e.EdadAproxMeses).HasColumnName("edad_aprox_meses");
            entity.Property(e => e.Especie)
                .HasColumnType("enum('PERRO','GATO')")
                .HasColumnName("especie");
            entity.Property(e => e.IdUsuario).HasColumnName("id_usuario");
            entity.Property(e => e.Nombre)
                .HasMaxLength(80)
                .HasColumnName("nombre");
            entity.Property(e => e.PesoKg)
                .HasPrecision(5, 2)
                .HasColumnName("peso_kg");
            entity.Property(e => e.Sexo)
                .HasColumnType("enum('MACHO','HEMBRA')")
                .HasColumnName("sexo");

            entity.HasOne(d => d.IdUsuarioNavigation).WithMany(p => p.Mascota)
                .HasForeignKey(d => d.IdUsuario)
                .HasConstraintName("fk_mascota_usuario");
        });

        modelBuilder.Entity<Municipio>(entity =>
        {
            entity.HasKey(e => e.IdMunicipio).HasName("PRIMARY");

            entity.ToTable("municipio");

            entity.HasIndex(e => e.Nombre, "uq_municipio_nombre").IsUnique();

            entity.Property(e => e.IdMunicipio).HasColumnName("id_municipio");
            entity.Property(e => e.Estado)
                .IsRequired()
                .HasDefaultValueSql("'1'")
                .HasColumnName("estado");
            entity.Property(e => e.Nombre)
                .HasMaxLength(80)
                .HasColumnName("nombre");
        });

        modelBuilder.Entity<Notificacion>(entity =>
        {
            entity.HasKey(e => e.IdNotificacion).HasName("PRIMARY");

            entity.ToTable("notificacion");

            entity.HasIndex(e => e.IdCampana, "ix_notif_campana");

            entity.HasIndex(e => new { e.IdUsuario, e.Enviada }, "ix_notif_usuario");

            entity.Property(e => e.IdNotificacion).HasColumnName("id_notificacion");
            entity.Property(e => e.Asunto)
                .HasMaxLength(200)
                .HasColumnName("asunto");
            entity.Property(e => e.Enviada).HasColumnName("enviada");
            entity.Property(e => e.FechaEnvio)
                .HasColumnType("datetime")
                .HasColumnName("fecha_envio");
            entity.Property(e => e.IdCampana).HasColumnName("id_campana");
            entity.Property(e => e.IdUsuario).HasColumnName("id_usuario");
            entity.Property(e => e.Mensaje)
                .HasColumnType("text")
                .HasColumnName("mensaje");
            entity.Property(e => e.Tipo)
                .HasColumnType("enum('BIENVENIDA','NUEVA_CAMPANA','CANCELACION_CAMPANA','CONFIRMACION_CITA','SEDE_APROBADA','SEDE_RECHAZADA','SEDE_SUSPENDIDA')")
                .HasColumnName("tipo");

            entity.HasOne(d => d.IdCampanaNavigation).WithMany(p => p.Notificacions)
                .HasForeignKey(d => d.IdCampana)
                .OnDelete(DeleteBehavior.SetNull)
                .HasConstraintName("fk_notif_campana");

            entity.HasOne(d => d.IdUsuarioNavigation).WithMany(p => p.Notificacions)
                .HasForeignKey(d => d.IdUsuario)
                .HasConstraintName("fk_notif_usuario");
        });

        modelBuilder.Entity<RegistroModeracion>(entity =>
        {
            entity.HasKey(e => e.IdRegistro).HasName("PRIMARY");

            entity.ToTable("registro_moderacion");

            entity.HasIndex(e => e.IdCampana, "ix_mod_campana");

            entity.HasIndex(e => e.IdSede, "ix_mod_sede");

            entity.HasIndex(e => e.IdUsuario, "ix_mod_usuario");

            entity.Property(e => e.IdRegistro).HasColumnName("id_registro");
            entity.Property(e => e.Accion)
                .HasColumnType("enum('REVISAR','APROBAR','RECHAZAR','SUSPENDER','REACTIVAR','ARCHIVAR','OCULTAR','MOSTRAR','EDITAR')")
                .HasColumnName("accion");
            entity.Property(e => e.Fecha)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("datetime")
                .HasColumnName("fecha");
            entity.Property(e => e.IdCampana).HasColumnName("id_campana");
            entity.Property(e => e.IdSede).HasColumnName("id_sede");
            entity.Property(e => e.IdUsuario).HasColumnName("id_usuario");
            entity.Property(e => e.Justificacion)
                .HasMaxLength(500)
                .HasColumnName("justificacion");

            entity.HasOne(d => d.IdCampanaNavigation).WithMany(p => p.RegistroModeracions)
                .HasForeignKey(d => d.IdCampana)
                .HasConstraintName("fk_mod_campana");

            entity.HasOne(d => d.IdSedeNavigation).WithMany(p => p.RegistroModeracions)
                .HasForeignKey(d => d.IdSede)
                .HasConstraintName("fk_mod_sede");

            entity.HasOne(d => d.IdUsuarioNavigation).WithMany(p => p.RegistroModeracions)
                .HasForeignKey(d => d.IdUsuario)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_mod_usuario");
        });

        modelBuilder.Entity<ReporteCampana>(entity =>
        {
            entity.HasKey(e => e.IdReporte).HasName("PRIMARY");

            entity.ToTable("reporte_campana");

            entity.HasIndex(e => e.IdCampana, "ix_reporte_campana");

            entity.HasIndex(e => e.IdUsuario, "ix_reporte_usuario");

            entity.Property(e => e.IdReporte).HasColumnName("id_reporte");
            entity.Property(e => e.IdCampana).HasColumnName("id_campana");
            entity.Property(e => e.IdUsuario).HasColumnName("id_usuario");
            entity.Property(e => e.Autor)
                .HasMaxLength(150)
                .HasDefaultValueSql("'Usuario anónimo'")
                .HasColumnName("autor");
            entity.Property(e => e.Tipo)
                .HasMaxLength(100)
                .HasColumnName("tipo");
            entity.Property(e => e.Descripcion)
                .HasColumnType("text")
                .HasColumnName("descripcion");
            entity.Property(e => e.Fecha)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("datetime")
                .HasColumnName("fecha");

            entity.HasOne(d => d.IdCampanaNavigation).WithMany(p => p.ReporteCampanas)
                .HasForeignKey(d => d.IdCampana)
                .HasConstraintName("fk_reporte_campana");

            entity.HasOne(d => d.IdUsuarioNavigation).WithMany(p => p.ReporteCampanas)
                .HasForeignKey(d => d.IdUsuario)
                .OnDelete(DeleteBehavior.SetNull)
                .HasConstraintName("fk_reporte_usuario");
        });

        modelBuilder.Entity<RequisitosPrequirurgico>(entity =>
        {
            entity.HasKey(e => e.IdRequisitos).HasName("PRIMARY");

            entity.ToTable("requisitos_prequirurgicos");

            entity.HasIndex(e => e.IdCampana, "uq_requisitos_campana").IsUnique();

            entity.Property(e => e.IdRequisitos).HasColumnName("id_requisitos");
            entity.Property(e => e.AyunoLiquidosHoras).HasColumnName("ayuno_liquidos_horas");
            entity.Property(e => e.AyunoSolidosHoras).HasColumnName("ayuno_solidos_horas");
            entity.Property(e => e.CondicionHigiene)
                .HasMaxLength(500)
                .HasColumnName("condicion_higiene");
            entity.Property(e => e.EdadMinimaMeses).HasColumnName("edad_minima_meses");
            entity.Property(e => e.IdCampana).HasColumnName("id_campana");
            entity.Property(e => e.MedidasTraslado)
                .HasMaxLength(500)
                .HasColumnName("medidas_traslado");
            entity.Property(e => e.PesoMinimoKg)
                .HasPrecision(4, 1)
                .HasColumnName("peso_minimo_kg");
            entity.Property(e => e.RestriccionGestacion)
                .HasMaxLength(500)
                .HasColumnName("restriccion_gestacion");

            entity.HasOne(d => d.IdCampanaNavigation).WithOne(p => p.RequisitosPrequirurgico)
                .HasForeignKey<RequisitosPrequirurgico>(d => d.IdCampana)
                .HasConstraintName("fk_requisitos_campana");
        });

        modelBuilder.Entity<Sede>(entity =>
        {
            entity.HasKey(e => e.IdSede).HasName("PRIMARY");

            entity.ToTable("sede");

            entity.HasIndex(e => new { e.IdMunicipio, e.Estado }, "ix_sede_municipio_estado");

            entity.Property(e => e.IdSede).HasColumnName("id_sede");
            entity.Property(e => e.AvisoFuncionamiento)
                .HasMaxLength(255)
                .HasColumnName("aviso_funcionamiento");
            entity.Property(e => e.CedulaProfesional)
                .HasMaxLength(20)
                .HasColumnName("cedula_profesional");
            entity.Property(e => e.CorreoOficial)
                .HasMaxLength(150)
                .HasColumnName("correo_oficial");
            entity.Property(e => e.Denominacion)
                .HasMaxLength(200)
                .HasColumnName("denominacion");
            entity.Property(e => e.DependenciaMunicipal)
                .HasMaxLength(150)
                .HasColumnName("dependencia_municipal");
            entity.Property(e => e.Estado)
                .HasDefaultValueSql("'PENDIENTE'")
                .HasColumnType("enum('PENDIENTE','EN_REVISION','APROBADA','RECHAZADA','SUSPENDIDA')")
                .HasColumnName("estado");
            entity.Property(e => e.FechaSolicitud)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("datetime")
                .HasColumnName("fecha_solicitud");
            entity.Property(e => e.FechaVerificacion)
                .HasColumnType("datetime")
                .HasColumnName("fecha_verificacion");
            entity.Property(e => e.IdMunicipio).HasColumnName("id_municipio");
            entity.Property(e => e.MotivoRechazo)
                .HasMaxLength(500)
                .HasColumnName("motivo_rechazo");
            entity.Property(e => e.NombramientoOficial)
                .HasMaxLength(255)
                .HasColumnName("nombramiento_oficial");
            entity.Property(e => e.Telefono)
                .HasMaxLength(15)
                .HasColumnName("telefono");
            entity.Property(e => e.TipoSede)
                .HasColumnType("enum('ORGANIZACION_CIVIL','CLINICA_PARTICULAR','DEPENDENCIA_GOBIERNO')")
                .HasColumnName("tipo_sede");

            entity.HasOne(d => d.IdMunicipioNavigation).WithMany(p => p.Sedes)
                .HasForeignKey(d => d.IdMunicipio)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_sede_municipio");
        });

        modelBuilder.Entity<SuscripcionMunicipio>(entity =>
        {
            entity.HasKey(e => new { e.IdUsuario, e.IdMunicipio })
                .HasName("PRIMARY")
                .HasAnnotation("MySql:IndexPrefixLength", new[] { 0, 0 });

            entity.ToTable("suscripcion_municipio");

            entity.HasIndex(e => e.IdMunicipio, "fk_susc_municipio");

            entity.Property(e => e.IdUsuario).HasColumnName("id_usuario");
            entity.Property(e => e.IdMunicipio).HasColumnName("id_municipio");
            entity.Property(e => e.FechaAlta)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("datetime")
                .HasColumnName("fecha_alta");

            entity.HasOne(d => d.IdMunicipioNavigation).WithMany(p => p.SuscripcionMunicipios)
                .HasForeignKey(d => d.IdMunicipio)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_susc_municipio");

            entity.HasOne(d => d.IdUsuarioNavigation).WithMany(p => p.SuscripcionMunicipios)
                .HasForeignKey(d => d.IdUsuario)
                .HasConstraintName("fk_susc_usuario");
        });

        modelBuilder.Entity<Ubicacion>(entity =>
        {
            entity.HasKey(e => e.IdUbicacion).HasName("PRIMARY");

            entity.ToTable("ubicacion");

            entity.HasIndex(e => e.IdMunicipio, "ix_ubicacion_municipio");

            entity.HasIndex(e => e.IdCampana, "uq_ubicacion_campana").IsUnique();

            entity.Property(e => e.IdUbicacion).HasColumnName("id_ubicacion");
            entity.Property(e => e.Direccion)
                .HasMaxLength(255)
                .HasColumnName("direccion");
            entity.Property(e => e.IdCampana).HasColumnName("id_campana");
            entity.Property(e => e.IdMunicipio).HasColumnName("id_municipio");
            entity.Property(e => e.Latitud)
                .HasPrecision(9, 6)
                .HasColumnName("latitud");
            entity.Property(e => e.Longitud)
                .HasPrecision(9, 6)
                .HasColumnName("longitud");
            entity.Property(e => e.NombreLugar)
                .HasMaxLength(150)
                .HasColumnName("nombre_lugar");
            entity.Property(e => e.Referencias)
                .HasMaxLength(255)
                .HasColumnName("referencias");

            entity.HasOne(d => d.IdCampanaNavigation).WithOne(p => p.Ubicacion)
                .HasForeignKey<Ubicacion>(d => d.IdCampana)
                .HasConstraintName("fk_ubicacion_campana");

            entity.HasOne(d => d.IdMunicipioNavigation).WithMany(p => p.Ubicacions)
                .HasForeignKey(d => d.IdMunicipio)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("fk_ubicacion_municipio");
        });

        modelBuilder.Entity<Usuario>(entity =>
        {
            entity.HasKey(e => e.IdUsuario).HasName("PRIMARY");

            entity.ToTable("usuario");

            entity.HasIndex(e => e.IdSede, "ix_usuario_sede");

            entity.HasIndex(e => e.Correo, "uq_usuario_correo").IsUnique();

            entity.Property(e => e.IdUsuario).HasColumnName("id_usuario");
            entity.Property(e => e.AceptaPolitica).HasColumnName("acepta_politica");
            entity.Property(e => e.Activo)
                .IsRequired()
                .HasDefaultValueSql("'1'")
                .HasColumnName("activo");
            entity.Property(e => e.ContrasenaHash)
                .HasMaxLength(255)
                .HasColumnName("contrasena_hash");
            entity.Property(e => e.Correo)
                .HasMaxLength(150)
                .HasColumnName("correo");
            entity.Property(e => e.CorreoConfirmado).HasColumnName("correo_confirmado");
            entity.Property(e => e.FechaRegistro)
                .HasDefaultValueSql("CURRENT_TIMESTAMP")
                .HasColumnType("datetime")
                .HasColumnName("fecha_registro");
            entity.Property(e => e.IdSede).HasColumnName("id_sede");
            entity.Property(e => e.Nombre)
                .HasMaxLength(150)
                .HasColumnName("nombre");
            entity.Property(e => e.Rol)
                .HasDefaultValueSql("'USUARIO_REGISTRADO'")
                .HasColumnType("enum('USUARIO_REGISTRADO','REPRESENTANTE_DE_SEDE','ADMINISTRADOR_GENERAL')")
                .HasColumnName("rol");

            entity.HasOne(d => d.IdSedeNavigation).WithMany(p => p.Usuarios)
                .HasForeignKey(d => d.IdSede)
                .OnDelete(DeleteBehavior.SetNull)
                .HasConstraintName("fk_usuario_sede");
        });

        OnModelCreatingPartial(modelBuilder);
    }

    partial void OnModelCreatingPartial(ModelBuilder modelBuilder);
}
