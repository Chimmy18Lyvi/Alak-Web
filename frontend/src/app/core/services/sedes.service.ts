import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';
import { delay, map, tap } from 'rxjs/operators';
import { MOCK_SEDES } from '../mocks';
import { AdminSedeMetrics, Sede, SedeFilter, SedeRegistrationDto } from '../models';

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
  denominacion: string;
  tipoSede: string;
  telefono: string;
  correoOficial: string;
  cedulaProfesional?: string;
  estado: string;
  fechaSolicitud: string;
}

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

  /** Envía el registro de una nueva sede a la API .NET (POST /api/Sedes) con estado PENDIENTE */
  registrarSedeReal(payload: CrearSedePayload, municipioNombre: string, responsable: string): Observable<SedeApiResponse> {
    return this.http.post<SedeApiResponse>(this.apiUrl, payload).pipe(
      tap((created) => {
        const newSede: Sede = {
          id: created.idSede,
          fechaIngreso: new Date(created.fechaSolicitud).toLocaleDateString('es-MX', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          }),
          entidad: created.denominacion,
          tipo: created.tipoSede,
          contacto: responsable || created.denominacion,
          telefono: created.telefono,
          email: created.correoOficial,
          municipio: municipioNombre,
          direccion: 'ZMG, Jalisco',
          cedula: created.cedulaProfesional ?? 'En revisión',
          responsable: responsable || created.denominacion,
          status: 'pendiente',
          docs: { acta: 'pendiente', cedula: 'pendiente' },
        };
        this.sedesSubject.next([newSede, ...this.sedesSubject.getValue()]);
      }),
    );
  }

  getSedes(filter?: SedeFilter): Observable<Sede[]> {
    const filtered = this.applyFilter(this.sedesSubject.getValue(), filter);
    return of(structuredClone(filtered)).pipe(delay(300));
  }

  getVerifiedSedes(): Observable<Sede[]> {
    return this.getSedes({ status: 'aprobada' });
  }

  getSedeById(id: number): Observable<Sede | undefined> {
    const found = this.sedesSubject.getValue().find((s) => s.id === id);
    return of(found ? structuredClone(found) : undefined).pipe(delay(300));
  }

  registerSede(dto: SedeRegistrationDto): Observable<Sede> {
    return this.registrarSedeReal(
      {
        idMunicipio: 1,
        denominacion: dto.orgName,
        tipoSede: 'CLINICA_PARTICULAR',
        telefono: dto.phone,
        correoOficial: dto.email,
        cedulaProfesional: dto.cedula,
      },
      dto.municipio,
      dto.contactName,
    ).pipe(
      map((created) => ({
        id: created.idSede,
        fechaIngreso: created.fechaSolicitud,
        entidad: created.denominacion,
        tipo: created.tipoSede,
        contacto: dto.contactName,
        telefono: created.telefono,
        email: created.correoOficial,
        municipio: dto.municipio,
        direccion: dto.address,
        cedula: dto.cedula,
        responsable: dto.contactName,
        status: 'pendiente',
        docs: { acta: 'pendiente', cedula: 'pendiente' },
      })),
    );
  }

  approveSede(id: number): Observable<Sede> {
    return this.updateSede(id, {
      status: 'aprobada',
      docs: { acta: 'aprobada', cedula: 'aprobada' },
      motivoRechazo: undefined,
    });
  }

  rejectSede(id: number, motivoRechazo: string): Observable<Sede> {
    return this.updateSede(id, {
      status: 'rechazada',
      motivoRechazo: motivoRechazo.trim(),
    });
  }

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
    if (!filter) return list;
    const search = filter.search?.trim().toLowerCase() ?? '';
    return list.filter((s) => {
      const matchStatus = !filter.status || filter.status === 'todas' || s.status === filter.status;
      const matchMunicipio = !filter.municipio || filter.municipio === 'Todos' || s.municipio === filter.municipio;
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