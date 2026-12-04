import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';
import { catchError, delay, map, tap } from 'rxjs/operators';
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

export interface CreateSedeCampaignRealDto extends CreateSedeCampaignDto {
  idSede?: number;
  descripcion?: string;
}

@Injectable({
  providedIn: 'root',
})
export class CampaignsService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:5164/api';

  private readonly publicCampaignsSubject = new BehaviorSubject<PublicCampaign[]>(
    structuredClone(MOCK_PUBLIC_CAMPAIGNS),
  );
  private readonly sedeCampaignsSubject = new BehaviorSubject<SedeCampaign[]>(
    structuredClone(MOCK_SEDE_CAMPAIGNS),
  );
  private readonly bookingsSubject = new BehaviorSubject<BookingConfirmation[]>([]);
  private readonly municipiosSubject = new BehaviorSubject<string[]>([...MUNICIPIOS_FILTER]);

  readonly publicCampaigns$: Observable<PublicCampaign[]> =
    this.publicCampaignsSubject.asObservable();

  readonly sedeCampaigns$: Observable<SedeCampaign[]> =
    this.sedeCampaignsSubject.asObservable();

  readonly bookings$: Observable<BookingConfirmation[]> =
    this.bookingsSubject.asObservable();

  readonly municipios$: Observable<string[]> = this.municipiosSubject.asObservable();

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

  constructor() {
    this.loadFromBackend();
  }

  loadFromBackend(idSede?: number): void {
    this.http.get<any[]>(`${this.apiUrl}/Municipios`).subscribe({
      next: (data) => {
        if (data && data.length > 0) {
          this.municipiosSubject.next(['Todos los municipios', ...data.map((m) => m.nombre)]);
        }
      },
      error: (err) => console.warn('Usando catálogo local de municipios:', err.message),
    });

    this.http.get<any[]>(`${this.apiUrl}/Campanas`).subscribe({
      next: (data) => {
        if (data) {
          this.publicCampaignsSubject.next(data.map((c) => this.mapApiToPublicCampaign(c)));
          const filteredForSede = idSede ? data.filter((c) => c.idSede === idSede) : data;
          this.sedeCampaignsSubject.next(filteredForSede.map((c) => this.mapApiToSedeCampaign(c)));
        }
      },
      error: (err) => console.warn('Usando campañas locales de respaldo:', err.message),
    });
  }

  getPublicCampaigns(filter?: PublicCampaignFilter): Observable<PublicCampaign[]> {
    const filtered = this.applyPublicFilter(this.publicCampaignsSubject.getValue(), filter);
    return of(structuredClone(filtered));
  }

  getPublicCampaignById(id: number): Observable<PublicCampaign | undefined> {
    const found = this.publicCampaignsSubject.getValue().find((c) => c.id === id);
    return of(found ? structuredClone(found) : undefined);
  }

  getCatalogOptions(): Observable<{
    municipios: string[];
    servicios: string[];
    modalidades: string[];
    slots: string[];
    tiposServicioSede: string[];
    requisitosSede: string[];
  }> {
    return of({
      municipios: this.municipiosSubject.getValue(),
      servicios: [...SERVICIOS_FILTER],
      modalidades: [...MODALIDADES_FILTER],
      slots: [...BOOKING_TIME_SLOTS],
      tiposServicioSede: [...TIPOS_SERVICIO_SEDE],
      requisitosSede: [...REQUISITOS_OPCIONES_SEDE],
    });
  }

  bookAppointment(request: BookingRequest): Observable<BookingConfirmation> {
    const payload = {
      campaignId: request.campaignId,
      slot: request.slot,
      petName: request.pet?.name ?? 'Mascota',
      petSpecies: request.pet?.species ?? 'Perro',
      petAge: request.pet?.age ?? '12',
      petWeight: request.pet?.weight ?? '10',
      fasting: request.checks?.fasting ?? true,
      healthy: request.checks?.healthy ?? true,
    };

    return this.http.post<any>(`${this.apiUrl}/Citas/agendar-publico`, payload).pipe(
      map((res) => ({
        folio: res.folio,
        campaignId: res.campaignId,
        campaignTitle: res.campaignTitle,
        location: res.location,
        date: res.date,
        slot: res.slot,
        pet: { ...request.pet },
        createdAt: res.createdAt,
      })),
      tap((saved) => {
        const current = this.bookingsSubject.getValue();
        this.bookingsSubject.next([saved, ...current]);
        this.loadFromBackend();
      }),
      catchError((err) => {
        console.error('Error al guardar cita en MySQL:', err);
        return throwError(() => new Error(err.error || 'No se pudo registrar la cita.'));
      }),
    );
  }

  getSedeCampaigns(status: 'todas' | SedeCampaignStatus = 'todas'): Observable<SedeCampaign[]> {
    const list = this.sedeCampaignsSubject.getValue();
    const filtered = status === 'todas' ? list : list.filter((c) => c.status === status);
    return of(structuredClone(filtered));
  }

  createSedeCampaign(dto: CreateSedeCampaignRealDto): Observable<SedeCampaign> {
    const payload = {
      idSede: dto.idSede ?? 0,
      titulo: dto.title,
      tipoServicio: dto.tipo,
      descripcion: dto.descripcion || `${dto.tipo} en ${dto.direccion} (${dto.municipio})`,
      municipioNombre: dto.municipio,
      nombreLugar: dto.direccion,
      direccion: dto.direccion,
      fechaInicio: dto.fecha,
      fechaFin: dto.fecha,
      horaApertura: dto.horaInicio || '08:30',
      horaCierre: dto.horaFin || '14:00',
      esGratuita: dto.costo === 'gratuito',
      cuotaRecuperacion:
        dto.costo === 'cuota' ? Number(String(dto.cuota).replace(/[^0-9.]/g, '')) || 150 : 0,
      habilitaCitas: true,
      cupoMaximo: dto.total ?? 30,
      requisitos: dto.requisitos ?? [],
    };

    return this.http.post<any>(`${this.apiUrl}/Campanas/crear-sede`, payload).pipe(
      tap(() => this.loadFromBackend(dto.idSede)),
      map((res) => this.mapApiToSedeCampaign(res)),
    );
  }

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

  toggleSedeCampaignCupo(id: number, idSede?: number): Observable<any> {
    return this.http
      .patch<any>(`${this.apiUrl}/Campanas/${id}/cupo`, {})
      .pipe(tap(() => this.loadFromBackend(idSede)));
  }

  getFolioDetalle(folio: string): Observable<any> {
    return this.http.get<any>(
      `${this.apiUrl}/Citas/detalle/${encodeURIComponent(folio.trim().toUpperCase())}`,
    );
  }

  updateCitaEstado(
    folio: string,
    estado: 'ATENDIDA' | 'CANCELADA' | 'NO_ASISTIO',
  ): Observable<any> {
    return this.http
      .patch<any>(`${this.apiUrl}/Citas/${encodeURIComponent(folio.trim().toUpperCase())}/estado`, {
        estado,
      })
      .pipe(tap(() => this.loadFromBackend()));
  }

  updateSedeCampaign(id: number, patch: Partial<SedeCampaign>): Observable<SedeCampaign> {
    const current = this.sedeCampaignsSubject.getValue();
    const target = current.find((c) => c.id === id);

    if (!target) {
      return throwError(() => new Error(`Campaña de sede #${id} no encontrada.`));
    }

    const updated: SedeCampaign = { ...target, ...patch };
    return of(structuredClone(updated)).pipe(
      delay(200),
      tap(() => {
        const nextList = this.sedeCampaignsSubject
          .getValue()
          .map((c) => (c.id === id ? updated : c));
        this.sedeCampaignsSubject.next(nextList);
      }),
    );
  }

  private mapApiToPublicCampaign(c: any): PublicCampaign {
    const disponible = c.cupoDisponible ?? 0;
    const maximo = c.cupoMaximo ?? 50;
    const gratuita = c.esGratuita !== false && (!c.cuotaRecuperacion || c.cuotaRecuperacion === 0);
    const servicios = c.servicios?.length ? c.servicios : ['ESTERILIZACION'];

    return {
      id: c.idCampana,
      img: 'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=800&q=80',
      imgAlt: c.titulo,
      title: c.titulo,
      organizer: c.sedeNombre || 'Sede Veterinaria ZMG',
      verified: c.sedeEstado === 'APROBADA',
      location: c.nombreLugar || c.sedeNombre || 'Sede Oficial',
      address: c.direccion || 'Zona Metropolitana de Guadalajara',
      municipio: c.municipio || 'Guadalajara',
      date: c.fechaInicio,
      hours: `${(c.horaApertura || '09:00').slice(0, 5)} - ${(c.horaCierre || '14:00').slice(0, 5)}`,
      tipo: this.formatServicioLabel(servicios[0]),
      modalidad: c.habilitaCitas !== false ? 'Cita previa' : 'Turno libre',
      costo: gratuita ? 'Gratuito' : 'Cuota',
      priceLabel: gratuita ? 'Gratuito' : `Cuota $${c.cuotaRecuperacion} MXN`,
      priceColor: gratuita ? 'green' : 'amber',
      availability: {
        status: disponible > 10 ? 'green' : disponible > 0 ? 'yellow' : 'open',
        label: disponible > 0 ? `${disponible} lugares disponibles` : 'Cupo lleno',
      },
      btnLabel: disponible > 0 ? 'Agendar Cita' : 'Cupo Lleno',
      btnStyle: disponible > 0 ? 'primary' : 'outline',
      requirements: c.requisitos?.length ? c.requisitos : ['Mascota sana y limpia'],
      services: servicios.map((s: string) => this.formatServicioLabel(s)),
      phone: c.sedeTelefono || '33 1234 5678',
      capacity: `${disponible} / ${maximo} lugares`,
      notes: c.descripcion || 'Jornada verificada de salud animal en la ZMG.',
    };
  }

  private mapApiToSedeCampaign(c: any): SedeCampaign {
    const maximo = c.cupoMaximo ?? 50;
    const disponible = c.cupoDisponible ?? 0;
    const gratuita = c.esGratuita !== false && (!c.cuotaRecuperacion || c.cuotaRecuperacion === 0);
    const servicios = c.servicios?.length ? c.servicios : ['ESTERILIZACION'];

    return {
      id: c.idCampana,
      idSede: c.idSede,
      title: c.titulo,
      tipo: this.formatServicioLabel(servicios[0]),
      municipio: c.municipio || 'Guadalajara',
      direccion: c.direccion || c.sedeNombre || 'Sede ZMG',
      fecha: c.fechaInicio,
      horaInicio: (c.horaApertura || '09:00').slice(0, 5),
      horaFin: (c.horaCierre || '14:00').slice(0, 5),
      costo: gratuita ? 'gratuito' : 'cuota',
      cuota: gratuita ? '' : `$${c.cuotaRecuperacion}`,
      cupoLleno: disponible === 0,
      status:
        c.estado === 'BORRADOR'
          ? 'borrador'
          : c.estado === 'CONCLUIDA' || c.estado === 'FINALIZADA'
            ? 'finalizada'
            : 'activa',
      inscritos: Math.max(0, maximo - disponible),
      total: maximo,
      requisitos: c.requisitos?.length ? c.requisitos : ['Mascota sana y limpia'],
    };
  }

  private formatServicioLabel(code: string): string {
    const labels: Record<string, string> = {
      ESTERILIZACION: 'Esterilización',
      VACUNACION: 'Vacunación Antirrábica',
      VACUNACION_ANTIRRABICA: 'Vacunación Antirrábica',
      DESPARASITACION: 'Desparasitación',
      CONSULTA: 'Consulta General',
      CONSULTA_GENERAL: 'Consulta General',
    };
    return labels[code] ?? code;
  }

  private applyPublicFilter(
    list: PublicCampaign[],
    filter?: PublicCampaignFilter,
  ): PublicCampaign[] {
    if (!filter) return list;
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
