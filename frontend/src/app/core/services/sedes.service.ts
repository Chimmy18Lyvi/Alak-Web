import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';
import { delay, map, tap } from 'rxjs/operators';
import { MOCK_SEDES } from '../mocks';
import { AdminSedeMetrics, Sede, SedeFilter, SedeRegistrationDto } from '../models';

@Injectable({
  providedIn: 'root',
})
export class SedesService {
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

  /** Reads and filters sedes in memory with simulated 300ms latency. */
  getSedes(filter?: SedeFilter): Observable<Sede[]> {
    const filtered = this.applyFilter(this.sedesSubject.getValue(), filter);
    return of(structuredClone(filtered)).pipe(delay(300));
  }

  /** Returns only verified/approved sedes. */
  getVerifiedSedes(): Observable<Sede[]> {
    return this.getSedes({ status: 'aprobada' });
  }

  /** Reads a single sede by ID. */
  getSedeById(id: number): Observable<Sede | undefined> {
    const found = this.sedesSubject.getValue().find((s) => s.id === id);
    return of(found ? structuredClone(found) : undefined).pipe(delay(300));
  }

  /** Registers a new sede application with pending verification status in memory. */
  registerSede(dto: SedeRegistrationDto): Observable<Sede> {
    const formattedDate = new Date().toLocaleDateString('es-MX', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const newSede: Sede = {
      id: Date.now(),
      fechaIngreso: formattedDate,
      entidad: dto.orgName,
      tipo: dto.type,
      contacto: dto.contactName,
      telefono: dto.phone,
      email: dto.email,
      municipio: dto.municipio,
      direccion: dto.address,
      cedula: dto.cedula,
      responsable: dto.contactName,
      status: 'pendiente',
      docs: { acta: 'pendiente', cedula: 'pendiente' },
    };

    return of(newSede).pipe(
      delay(300),
      tap((created) => {
        const current = this.sedesSubject.getValue();
        this.sedesSubject.next([created, ...current]);
      }),
    );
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
