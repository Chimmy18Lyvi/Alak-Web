import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';
import { catchError, delay, map, tap } from 'rxjs/operators';
import { MOCK_SEDES } from '../mocks';
import { AdminSedeMetrics, Sede, SedeFilter, SedeRegistrationDto } from '../models';

@Injectable({
  providedIn: 'root',
})
export class SedesService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:5164/api/Sedes';

  private readonly sedesSubject = new BehaviorSubject<Sede[]>(structuredClone(MOCK_SEDES));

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
    this.http.get<any[]>(this.apiUrl).subscribe({
      next: (data) => {
        if (data && data.length > 0) {
          this.sedesSubject.next(data.map((s) => this.mapApiToSede(s)));
        }
      },
      error: (err) => console.warn('Usando catálogo local de sedes:', err.message),
    });
  }

  /** Reads and filters sedes in memory with simulated 300ms latency. */
  getSedes(filter?: SedeFilter): Observable<Sede[]> {
    const filtered = this.applyFilter(this.sedesSubject.getValue(), filter);
    return of(structuredClone(filtered)).pipe(delay(100));
  }

  /** Returns only verified/approved sedes. */
  getVerifiedSedes(): Observable<Sede[]> {
    return this.getSedes({ status: 'aprobada' });
  }

  /** Reads a single sede by ID. */
  getSedeById(id: number): Observable<Sede | undefined> {
    const found = this.sedesSubject.getValue().find((s) => s.id === id);
    return of(found ? structuredClone(found) : undefined).pipe(delay(100));
  }

  /** Registers a new sede application in MySQL via POST /api/Sedes/solicitud. */
  registerSede(dto: SedeRegistrationDto): Observable<Sede> {
    return this.http.post<any>(`${this.apiUrl}/solicitud`, dto).pipe(
      map((res): Sede => ({
        id: res.id,
        fechaIngreso: res.fechaIngreso || this.formatToday(),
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
        const current = this.sedesSubject.getValue();
        this.sedesSubject.next([created, ...current]);
      }),
      catchError((err) => {
        console.error('Error al registrar sede en MySQL:', err);
        return throwError(
          () => new Error(err?.error?.message || 'No se pudo enviar la solicitud de sede.'),
        );
      }),
    );
  }

  private mapApiToSede(s: any): Sede {
    const estadoRaw = String(s.estado || 'PENDIENTE').toUpperCase();
    const status =
      estadoRaw === 'APROBADA'
        ? 'aprobada'
        : estadoRaw === 'RECHAZADA'
          ? 'rechazada'
          : 'pendiente';

    const tipoMap: Record<string, string> = {
      ORGANIZACION_CIVIL: 'Organización civil (OSC)',
      CLINICA_PARTICULAR: 'Clínica veterinaria acreditada',
      DEPENDENCIA_GOBIERNO: 'Dependencia municipal',
    };

    return {
      id: s.idSede,
      fechaIngreso: s.fechaSolicitud ? String(s.fechaSolicitud).slice(0, 10) : this.formatToday(),
      entidad: s.denominacion,
      tipo: tipoMap[s.tipoSede] || s.tipoSede || 'Clínica veterinaria acreditada',
      contacto: s.nombramientoOficial || s.denominacion,
      telefono: s.telefono || '',
      email: s.correoOficial || '',
      municipio: s.idMunicipioNavigation?.nombre || 'Guadalajara',
      direccion: s.avisoFuncionamiento || s.dependenciaMunicipal || 'ZMG, Jalisco',
      cedula: s.cedulaProfesional || 'PENDIENTE',
      responsable: s.nombramientoOficial || s.denominacion,
      status,
      docs: {
        acta: status === 'aprobada' ? 'aprobada' : status === 'rechazada' ? 'rechazada' : 'pendiente',
        cedula: status === 'aprobada' ? 'aprobada' : status === 'rechazada' ? 'rechazada' : 'pendiente',
      },
      motivoRechazo: s.motivoRechazo || undefined,
    };
  }

  private formatToday(): string {
    return new Date().toLocaleDateString('es-MX', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }

  /** Approves a sede application and marks attached documents as approved in memory. */
  approveSede(id: number): Observable<Sede> {
    return this.updateSede(id, {
      status: 'aprobada',
      docs: { acta: 'aprobada', cedula: 'aprobada' },
      motivoRechazo: undefined,
    });
  }

  /** Rejects a sede application with a required justification reason in memory. */
  rejectSede(id: number, motivoRechazo: string): Observable<Sede> {
    return this.updateSede(id, {
      status: 'rechazada',
      motivoRechazo: motivoRechazo.trim(),
    });
  }

  /** Edits an existing sede record in memory. */
  updateSede(id: number, patch: Partial<Sede>): Observable<Sede> {
    const current = this.sedesSubject.getValue();
    const target = current.find((s) => s.id === id);

    if (!target) {
      return throwError(() => new Error(`Sede #${id} no encontrada.`));
    }

    const updated: Sede = { ...target, ...patch };

    return of(structuredClone(updated)).pipe(
      delay(300),
      tap(() => {
        const nextList = this.sedesSubject
          .getValue()
          .map((s) => (s.id === id ? updated : s));
        this.sedesSubject.next(nextList);
      }),
    );
  }

  private applyFilter(list: Sede[], filter?: SedeFilter): Sede[] {
    if (!filter) {
      return list;
    }

    const search = filter.search?.trim().toLowerCase() ?? '';

    return list.filter((s) => {
      const matchStatus =
        !filter.status || filter.status === 'todas' || s.status === filter.status;
      const matchMunicipio =
        !filter.municipio ||
        filter.municipio === 'Todos' ||
        s.municipio === filter.municipio;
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
