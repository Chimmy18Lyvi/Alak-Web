import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import {
  AdminSedeMetrics,
  DocumentoSedeItem,
  DocumentoSedeUpload,
  Sede,
  SedeFilter,
  SedeRegistrationDto,
  SedeStatus,
} from '../models';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

export interface CrearSedePayload {
  idMunicipio?: number;
  municipio?: string;
  denominacion: string;
  tipoSede: string;
  telefono: string;
  correoOficial: string;
  cedulaProfesional?: string;
  dependenciaMunicipal?: string;
  direccion?: string;
  responsable?: string;
  servicios?: string[];
  contrasena: string;
  confirmarContrasena: string;
  aceptaPolitica: boolean;
  documentos?: DocumentoSedeUpload[];
}

export interface SedeApiResponse {
  idSede: number;
  idMunicipio: number;
  municipioNombre: string;
  denominacion: string;
  tipoSede: string;
  telefono: string;
  correoOficial: string;
  cedulaProfesional?: string;
  dependenciaMunicipal?: string;
  nombramientoOficial?: string;
  avisoFuncionamiento?: string;
  estado: string;
  motivoRechazo?: string;
  fechaSolicitud: string;
  documentos?: DocumentoSedeItem[];
}

@Injectable({
  providedIn: 'root',
})
export class SedesService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly apiUrl = `${environment.apiBaseUrl}/Sedes`;

  private readonly sedesSubject = new BehaviorSubject<Sede[]>([]);

  readonly sedes$: Observable<Sede[]> = this.sedesSubject.asObservable();

  readonly verifiedSedes$: Observable<Sede[]> = this.sedes$.pipe(
    map((sedes) => sedes.filter((s) => s.status === 'aprobada')),
  );

  readonly adminMetrics$: Observable<AdminSedeMetrics> = this.sedes$.pipe(
    map((sedes) => ({
      pendiente: sedes.filter((s) => s.status === 'pendiente').length,
      aprobada: sedes.filter((s) => s.status === 'aprobada').length,
      rechazada: sedes.filter((s) => s.status === 'rechazada').length,
      total: sedes.length,
    })),
  );

  constructor() {
    this.loadFromBackend();
  }

  loadFromBackend(): void {
    if (!this.authService.isAdmin() && !this.authService.isSede()) {
      return;
    }

    this.refreshSedes().subscribe({
      error: (err) => {
        console.warn('No se pudieron cargar sedes desde el backend:', err?.message);
      },
    });
  }

  /** Sincroniza la lista completa desde MySQL (GET /api/Sedes) */
  refreshSedes(): Observable<Sede[]> {
    return this.http.get<SedeApiResponse[]>(this.apiUrl).pipe(
      map((items) => items.map((item) => this.mapApiToSede(item))),
      tap((mapped) => this.sedesSubject.next(mapped)),
    );
  }

  /** Obtiene y filtra sedes reales desde el backend */
  getSedes(filter?: SedeFilter): Observable<Sede[]> {
    return this.refreshSedes().pipe(
      map((list) => this.applyFilter(list, filter)),
      catchError(() => of(this.applyFilter(this.sedesSubject.getValue(), filter))),
    );
  }

  getVerifiedSedes(): Observable<Sede[]> {
    return this.getSedes({ status: 'aprobada' });
  }

  getSedeById(id: number): Observable<Sede | undefined> {
    return this.http
      .get<SedeApiResponse>(`${this.apiUrl}/${id}`)
      .pipe(map((item) => this.mapApiToSede(item)));
  }

  /** Registra una nueva sede y su usuario gestor en MySQL (POST /api/Sedes) */
  registerSede(dto: SedeRegistrationDto): Observable<Sede> {
    const payload: CrearSedePayload = {
      municipio: dto.municipio,
      denominacion: dto.orgName,
      tipoSede: dto.type,
      telefono: dto.phone,
      correoOficial: dto.email,
      cedulaProfesional: dto.cedula,
      direccion: dto.address,
      responsable: dto.contactName,
      servicios: dto.services,
      contrasena: dto.password,
      confirmarContrasena: dto.confirmPassword,
      aceptaPolitica: dto.aceptaPolitica,
      documentos: dto.documentos?.length ? dto.documentos : undefined,
    };

    return this.http.post<SedeApiResponse>(this.apiUrl, payload).pipe(
      map((created) => this.mapApiToSede(created)),
      tap((mapped) => {
        this.sedesSubject.next([mapped, ...this.sedesSubject.getValue()]);
      }),
      catchError((err) => {
        console.error('Error al registrar sede en MySQL:', err);
        return throwError(
          () => new Error(err?.error?.message || 'No se pudo enviar la solicitud de sede.'),
        );
      }),
    );
  }

  /** Aprueba una sede en MySQL (PUT /api/Sedes/{id}/aprobar) */
  approveSede(id: number): Observable<Sede> {
    return this.http.put<SedeApiResponse>(`${this.apiUrl}/${id}/aprobar`, {}).pipe(
      map((updated) => this.mapApiToSede(updated)),
      tap((mapped) => {
        const nextList = this.sedesSubject
          .getValue()
          .map((s) => (s.id === id ? mapped : s));
        this.sedesSubject.next(nextList);
      }),
    );
  }

  /** Rechaza una sede en MySQL con motivo obligatorio (PUT /api/Sedes/{id}/rechazar) */
  rejectSede(id: number, motivoRechazo: string): Observable<Sede> {
    return this.http
      .put<SedeApiResponse>(`${this.apiUrl}/${id}/rechazar`, {
        motivoRechazo: motivoRechazo.trim(),
      })
      .pipe(
        map((updated) => this.mapApiToSede(updated)),
        tap((mapped) => {
          const nextList = this.sedesSubject
            .getValue()
            .map((s) => (s.id === id ? mapped : s));
          this.sedesSubject.next(nextList);
        }),
      );
  }

  /** Sube un documento en Base64 a una sede existente */
  uploadDocumento(idSede: number, documento: DocumentoSedeUpload): Observable<DocumentoSedeItem> {
    return this.http.post<DocumentoSedeItem>(`${this.apiUrl}/${idSede}/documentos`, documento);
  }

  /** Descarga el binario del documento desde Azure Blob Storage vía API */
  downloadDocumento(idSede: number, idDocumento: number): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${idSede}/documentos/${idDocumento}/archivo`, {
      responseType: 'blob',
    });
  }

  private mapApiToSede(item: SedeApiResponse): Sede {
    const statusMap: Record<string, SedeStatus> = {
      PENDIENTE: 'pendiente',
      APROBADA: 'aprobada',
      RECHAZADA: 'rechazada',
    };

    const tipoLabels: Record<string, string> = {
      CLINICA_PARTICULAR: 'Clínica Particular',
      ORGANIZACION_CIVIL: 'Organización Civil (AC)',
      DEPENDENCIA_GOBIERNO: 'Dependencia de Gobierno',
    };

    const status = statusMap[item.estado] ?? 'pendiente';
    const docStatus =
      status === 'aprobada' ? 'aprobada' : status === 'rechazada' ? 'rechazada' : 'pendiente';

    return {
      id: item.idSede,
      fechaIngreso: new Date(item.fechaSolicitud).toLocaleDateString('es-MX', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      entidad: item.denominacion,
      tipo: tipoLabels[item.tipoSede] ?? item.tipoSede,
      contacto: item.nombramientoOficial || item.dependenciaMunicipal || item.denominacion,
      telefono: item.telefono,
      email: item.correoOficial,
      municipio: item.municipioNombre || 'Guadalajara',
      direccion: item.avisoFuncionamiento || item.dependenciaMunicipal || 'ZMG, Jalisco',
      cedula: item.cedulaProfesional ?? 'No registrada',
      responsable: item.nombramientoOficial || item.dependenciaMunicipal || 'Titular de Sede',
      status,
      docs: { acta: docStatus, cedula: docStatus },
      documentos: item.documentos ?? [],
      motivoRechazo: item.motivoRechazo,
    };
  }

  private applyFilter(list: Sede[], filter?: SedeFilter): Sede[] {
    if (!filter) return list;
    const search = filter.search?.trim().toLowerCase() ?? '';
    return list.filter((s) => {
      const matchStatus = !filter.status || filter.status === 'todas' || s.status === filter.status;
      const matchMunicipio =
        !filter.municipio || filter.municipio === 'Todos' || s.municipio === filter.municipio;
      const matchSearch =
        !search ||
        s.entidad.toLowerCase().includes(search) ||
        s.contacto.toLowerCase().includes(search) ||
        s.municipio.toLowerCase().includes(search) ||
        s.email.toLowerCase().includes(search);
      return matchStatus && matchMunicipio && matchSearch;
    });
  }
}
