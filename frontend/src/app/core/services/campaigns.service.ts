import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';
import { delay, map, tap } from 'rxjs/operators';
import {
  BOOKING_TIME_SLOTS,
  MODALIDADES_FILTER,
  MOCK_PUBLIC_CAMPAIGNS,
  MOCK_SEDE_CAMPAIGNS,
  MUNICIPIOS_FILTER,
  REQUISITOS_OPCIONES_SEDE,
  SERVICIOS_FILTER,
  TIPOS_SERVICIO_SEDE,
} from '../mocks';
import {
  BookingConfirmation,
  BookingRequest,
  CreateSedeCampaignDto,
  PublicCampaign,
  PublicCampaignFilter,
  SedeCampaign,
  SedeCampaignMetrics,
  SedeCampaignStatus,
  UpdateSedeCampaignScheduleDto,
} from '../models';

@Injectable({
  providedIn: 'root',
})
export class CampaignsService {
  private readonly publicCampaignsSubject = new BehaviorSubject<PublicCampaign[]>(
    structuredClone(MOCK_PUBLIC_CAMPAIGNS),
  );
  private readonly sedeCampaignsSubject = new BehaviorSubject<SedeCampaign[]>(
    structuredClone(MOCK_SEDE_CAMPAIGNS),
  );
  private readonly bookingsSubject = new BehaviorSubject<BookingConfirmation[]>([]);

  readonly publicCampaigns$: Observable<PublicCampaign[]> =
    this.publicCampaignsSubject.asObservable();

  readonly sedeCampaigns$: Observable<SedeCampaign[]> =
    this.sedeCampaignsSubject.asObservable();

  readonly bookings$: Observable<BookingConfirmation[]> =
    this.bookingsSubject.asObservable();

  readonly sedeMetrics$: Observable<SedeCampaignMetrics> = this.sedeCampaigns$.pipe(
    map((campaigns) => {
      const activas = campaigns.filter((c) => c.status === 'activa').length;
      const borradores = campaigns.filter((c) => c.status === 'borrador').length;
      const finalizadas = campaigns.filter((c) => c.status === 'finalizada').length;
      const totalInscritos = campaigns.reduce((acc, c) => acc + c.inscritos, 0);
      const capacidadTotal = campaigns.reduce((acc, c) => acc + c.total, 0);
      const ocupacionPorcentaje =
        capacidadTotal > 0 ? Math.round((totalInscritos / capacidadTotal) * 100) : 0;

      return {
        activas,
        borradores,
        finalizadas,
        total: campaigns.length,
        totalInscritos,
        capacidadTotal,
        ocupacionPorcentaje,
      };
    }),
  );

  /** Reads and filters public campaigns from memory with simulated 300ms latency. */
  getPublicCampaigns(filter?: PublicCampaignFilter): Observable<PublicCampaign[]> {
    const filtered = this.applyPublicFilter(this.publicCampaignsSubject.getValue(), filter);
    return of(structuredClone(filtered)).pipe(delay(300));
  }

  /** Reads a single public campaign by ID with simulated 300ms latency. */
  getPublicCampaignById(id: number): Observable<PublicCampaign | undefined> {
    const found = this.publicCampaignsSubject.getValue().find((c) => c.id === id);
    return of(found ? structuredClone(found) : undefined).pipe(delay(300));
  }

  /** Returns landing filter catalogs and booking slots. */
  getCatalogOptions(): Observable<{
    municipios: string[];
    servicios: string[];
    modalidades: string[];
    slots: string[];
    tiposServicioSede: string[];
    requisitosSede: string[];
  }> {
    return of({
      municipios: [...MUNICIPIOS_FILTER],
      servicios: [...SERVICIOS_FILTER],
      modalidades: [...MODALIDADES_FILTER],
      slots: [...BOOKING_TIME_SLOTS],
      tiposServicioSede: [...TIPOS_SERVICIO_SEDE],
      requisitosSede: [...REQUISITOS_OPCIONES_SEDE],
    }).pipe(delay(300));
  }

  /** Simulates booking an appointment and stores the generated digital folio in memory. */
  bookAppointment(request: BookingRequest): Observable<BookingConfirmation> {
    const campaign = this.publicCampaignsSubject
      .getValue()
      .find((c) => c.id === request.campaignId);

    if (!campaign) {
      return throwError(() => new Error(`Campaña #${request.campaignId} no encontrada.`));
    }

    const confirmation: BookingConfirmation = {
      folio: `ALK-${campaign.id}${Date.now().toString().slice(-5)}`,
      campaignId: campaign.id,
      campaignTitle: campaign.title,
      location: campaign.location,
      date: campaign.date,
      slot: request.slot,
      pet: { ...request.pet },
      createdAt: new Date().toISOString(),
    };

    return of(confirmation).pipe(
      delay(300),
      tap((saved) => {
        const current = this.bookingsSubject.getValue();
        this.bookingsSubject.next([saved, ...current]);
      }),
    );
  }

  /** Reads and optionally filters campaigns managed in the Sede panel. */
  getSedeCampaigns(status: 'todas' | SedeCampaignStatus = 'todas'): Observable<SedeCampaign[]> {
    const list = this.sedeCampaignsSubject.getValue();
    const filtered = status === 'todas' ? list : list.filter((c) => c.status === status);
    return of(structuredClone(filtered)).pipe(delay(300));
  }

  /** Creates a new Sede campaign (published or draft) in memory. */
  createSedeCampaign(dto: CreateSedeCampaignDto): Observable<SedeCampaign> {
    const newCampaign: SedeCampaign = {
      id: Date.now(),
      title: dto.title,
      tipo: dto.tipo,
      municipio: dto.municipio,
      direccion: dto.direccion,
      fecha: dto.fecha,
      horaInicio: dto.horaInicio,
      horaFin: dto.horaFin,
      costo: dto.costo,
      cuota: dto.costo === 'cuota' ? dto.cuota : '',
      cupoLleno: false,
      status: dto.asDraft ? 'borrador' : 'activa',
      inscritos: 0,
      total: dto.total ?? 80,
      requisitos: [...dto.requisitos],
    };

    return of(newCampaign).pipe(
      delay(300),
      tap((created) => {
        const current = this.sedeCampaignsSubject.getValue();
        this.sedeCampaignsSubject.next([created, ...current]);
      }),
    );
  }

  /** Updates date/schedule of a Sede campaign in memory. */
  updateSedeCampaignSchedule(
    id: number,
    schedule: UpdateSedeCampaignScheduleDto,
  ): Observable<SedeCampaign> {
    return this.updateSedeCampaign(id, {
      fecha: schedule.fecha,
      horaInicio: schedule.horaInicio,
      horaFin: schedule.horaFin,
    });
  }

  /** Toggles the full-capacity flag of a Sede campaign in memory. */
  toggleSedeCampaignCupo(id: number): Observable<SedeCampaign> {
    const existing = this.sedeCampaignsSubject.getValue().find((c) => c.id === id);
    if (!existing) {
      return throwError(() => new Error(`Campaña de sede #${id} no encontrada.`));
    }
    return this.updateSedeCampaign(id, { cupoLleno: !existing.cupoLleno });
  }

  /** Generic partial update for a Sede campaign in memory. */
  updateSedeCampaign(id: number, patch: Partial<SedeCampaign>): Observable<SedeCampaign> {
    const current = this.sedeCampaignsSubject.getValue();
    const target = current.find((c) => c.id === id);

    if (!target) {
      return throwError(() => new Error(`Campaña de sede #${id} no encontrada.`));
    }

    const updated: SedeCampaign = { ...target, ...patch };

    return of(structuredClone(updated)).pipe(
      delay(300),
      tap(() => {
        const nextList = this.sedeCampaignsSubject
          .getValue()
          .map((c) => (c.id === id ? updated : c));
        this.sedeCampaignsSubject.next(nextList);
      }),
    );
  }

  private applyPublicFilter(
    list: PublicCampaign[],
    filter?: PublicCampaignFilter,
  ): PublicCampaign[] {
    if (!filter) {
      return list;
    }

    const searchTerm = filter.search?.trim().toLowerCase() ?? '';

    return list.filter((c) => {
      const matchMunicipio =
        !filter.municipio ||
        filter.municipio === 'Todos los municipios' ||
        c.municipio === filter.municipio;

      const matchServicio =
        !filter.servicio ||
        filter.servicio === 'Todos los servicios' ||
        c.services.some((sv) =>
          sv.toLowerCase().includes(filter.servicio!.toLowerCase().split(' ')[0]),
        );

      const matchModalidad =
        !filter.modalidad ||
        filter.modalidad === 'Todas las modalidades' ||
        c.modalidad.toLowerCase().includes(filter.modalidad.toLowerCase().split(' ')[0]);

      const matchSearch =
        !searchTerm ||
        c.title.toLowerCase().includes(searchTerm) ||
        c.organizer.toLowerCase().includes(searchTerm) ||
        c.location.toLowerCase().includes(searchTerm) ||
        c.municipio.toLowerCase().includes(searchTerm);

      return matchMunicipio && matchServicio && matchModalidad && matchSearch;
    });
  }
}
