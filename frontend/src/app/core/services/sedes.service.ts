import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import { MOCK_SEDES } from '../mocks';
import { AdminSedeMetrics, Sede, SedeFilter, SedeRegistrationDto, SedeStatus } from '../models';

export interface CrearSedePayload {
  idMunicipio: number;
  denominacion: string;
  tipoSede: 'ORGANIZACION_CIVIL' | 'CLINICA_PARTICULAR' | 'DEPENDENCIA_GOBIERNO';
  telefono: string;
  correoOficial: string;
  cedulaProfesional?: string;
  dependenciaMunicipal?: string;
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
  estado: string;
  motivoRechazo?: string;
  fechaSolicitud: string;
  fechaValidacion?: string;
}

@Injectable({
  providedIn: 'root',
})
export class SedesService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:5164/api/Sedes';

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
    this.refreshSedes().subscribe({
      error: (err) => {
        console.warn('Usando catálogo local de sedes:', err?.message);
        if (this.sedesSubject.getValue().length === 0) {
          this.sedesSubject.next(structuredClone(MOCK_SEDES));
        }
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

  /** Registra una nueva sede en MySQL (POST /api/Sedes) */
  registrarSedeReal(
    payload: CrearSedePayload,
    _municipioNombre?: string,
    _responsable?: string,
  ): Observable<SedeApiResponse> {
    return this.http.post<SedeApiResponse>(this.apiUrl, payload).pipe(
      tap((created) => {
        const mapped = this.mapApiToSede(created);
        this.sedesSubject.next([mapped, ...this.sedesSubject.getValue()]);
      }),
    );
  }

  /** Registra una nueva solicitud de sede desde el modal de 2 pasos (POST /api/Sedes/solicitud) */
  registerSede(dto: SedeRegistrationDto): Observable<Sede> {
    return this.http.post<any>(`${this.apiUrl}/solicitud`, dto).pipe(
      map((res): Sede => ({
        id: res.id,
        fechaIngreso: res.fechaIngreso || new Date().toLocaleDateString('es-MX', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
        entidad: res.entidad || dto.orgName,
        tipo: res.tipo || dto.type,
        contacto: res.responsable || dto.contactName,
        telefono: res.telefono || dto.phone,
        email: res.email || dto.email,
        municipio: res.municipio || dto.municipio,
        direccion: res.direccion || dto.address,
        cedula: res.cedula || dto.cedula,
        responsable: res.responsable || dto.contactName,
        status: 'pendiente',
        docs: { acta: 'pendiente', cedula: 'pendiente' },
      })),
      tap((created) => {
        this.sedesSubject.next([created, ...this.sedesSubject.getValue()]);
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
      contacto: item.dependenciaMunicipal ?? item.denominacion,
      telefono: item.telefono,
      email: item.correoOficial,
      municipio: item.municipioNombre || 'Guadalajara',
      direccion: item.dependenciaMunicipal || 'ZMG, Jalisco',
      cedula: item.cedulaProfesional ?? 'No registrada',
      responsable: item.dependenciaMunicipal ?? 'Titular de Sede',
      status,
      docs: { acta: docStatus, cedula: docStatus },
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
