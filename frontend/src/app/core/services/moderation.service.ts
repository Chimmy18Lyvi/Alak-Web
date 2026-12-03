import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';
import { delay, map, tap } from 'rxjs/operators';
import { MOCK_AUDIT_CAMPAIGNS } from '../mocks';
import {
  AuditCampaign,
  AuditHistoryEntry,
  CampaignReport,
  CreateReportDto,
  ModerationFilter,
  ModerationMetrics,
} from '../models';

@Injectable({
  providedIn: 'root',
})
export class ModerationService {
  private readonly auditCampaignsSubject = new BehaviorSubject<AuditCampaign[]>(
    structuredClone(MOCK_AUDIT_CAMPAIGNS),
  );

  readonly auditCampaigns$: Observable<AuditCampaign[]> =
    this.auditCampaignsSubject.asObservable();

  readonly moderationMetrics$: Observable<ModerationMetrics> = this.auditCampaigns$.pipe(
    map((campaigns) => ({
      todos: campaigns.length,
      activa: campaigns.filter((c) => c.status === 'activa').length,
      reportada: campaigns.filter((c) => c.status === 'reportada').length,
      suspendida: campaigns.filter((c) => c.status === 'suspendida').length,
      archivada: campaigns.filter((c) => c.status === 'archivada').length,
      totalReportes: campaigns.reduce((acc, c) => acc + c.reportes.length, 0),
    })),
  );

  /** Reads and filters moderation audit campaigns in memory with simulated 300ms latency. */
  getAuditCampaigns(filter?: ModerationFilter): Observable<AuditCampaign[]> {
    const filtered = this.applyFilter(this.auditCampaignsSubject.getValue(), filter);
    return of(structuredClone(filtered)).pipe(delay(300));
  }

  /** Reads a single audit campaign by ID. */
  getAuditCampaignById(id: number): Observable<AuditCampaign | undefined> {
    const found = this.auditCampaignsSubject.getValue().find((c) => c.id === id);
    return of(found ? structuredClone(found) : undefined).pipe(delay(300));
  }

  /** Toggles public visibility for an audited campaign and logs the action in memory. */
  toggleVisibility(id: number, visiblePublico: boolean): Observable<AuditCampaign> {
    const accion = visiblePublico
      ? 'Campaña restaurada al catálogo'
      : 'Campaña ocultada del catálogo';
    return this.updateAuditCampaign(id, { visiblePublico }, accion);
  }

  /** Edits title/description/details of an audited campaign in memory. */
  editCampaignContent(
    id: number,
    titulo: string,
    descripcion: string,
  ): Observable<AuditCampaign> {
    return this.updateAuditCampaign(
      id,
      { titulo, descripcion },
      'Datos de campaña editados por admin',
    );
  }

  /** Suspends a campaign and hides it from the public catalog. */
  suspendCampaign(id: number, motivo: string): Observable<AuditCampaign> {
    return this.updateAuditCampaign(
      id,
      { status: 'suspendida', visiblePublico: false },
      `Suspendida: ${motivo.slice(0, 40)}…`,
    );
  }

  /** Archives a campaign and removes it from the public catalog. */
  archiveCampaign(id: number, motivo: string): Observable<AuditCampaign> {
    return this.updateAuditCampaign(
      id,
      { status: 'archivada', visiblePublico: false },
      `Archivada: ${motivo.slice(0, 40)}…`,
    );
  }

  /** Reactivates a suspended/archived campaign and restores public visibility. */
  restoreCampaign(id: number): Observable<AuditCampaign> {
    return this.updateAuditCampaign(
      id,
      { status: 'activa', visiblePublico: true },
      'Campaña reactivada',
    );
  }

  /** Adds a citizen report to a campaign and marks it for review. */
  addCitizenReport(campaignId: number, dto: CreateReportDto): Observable<AuditCampaign> {
    const current = this.auditCampaignsSubject.getValue();
    const target = current.find((c) => c.id === campaignId);

    if (!target) {
      return throwError(() => new Error(`Campaña en auditoría #${campaignId} no encontrada.`));
    }

    const newReport: CampaignReport = {
      id: Date.now(),
      autor: dto.autor || 'Usuario anónimo',
      fecha: this.formatToday(),
      tipo: dto.tipo,
      descripcion: dto.descripcion,
    };

    return this.updateAuditCampaign(
      campaignId,
      {
        status: target.status === 'activa' ? 'reportada' : target.status,
        reportes: [...target.reportes, newReport],
      },
      `Nuevo reporte recibido (${dto.tipo})`,
      'Sistema',
    );
  }

  /** Generic in-memory update with optional audit history entry. */
  updateAuditCampaign(
    id: number,
    patch: Partial<AuditCampaign>,
    accion?: string,
    admin = 'Admin General',
  ): Observable<AuditCampaign> {
    const current = this.auditCampaignsSubject.getValue();
    const target = current.find((c) => c.id === id);

    if (!target) {
      return throwError(() => new Error(`Campaña en auditoría #${id} no encontrada.`));
    }

    const newHistory: AuditHistoryEntry[] = accion
      ? [...target.historial, { fecha: this.formatToday(), accion, admin }]
      : target.historial;

    const updated: AuditCampaign = {
      ...target,
      ...patch,
      historial: newHistory,
    };

    return of(structuredClone(updated)).pipe(
      delay(300),
      tap(() => {
        const nextList = this.auditCampaignsSubject
          .getValue()
          .map((c) => (c.id === id ? updated : c));
        this.auditCampaignsSubject.next(nextList);
      }),
    );
  }

  private applyFilter(list: AuditCampaign[], filter?: ModerationFilter): AuditCampaign[] {
    if (!filter) {
      return list;
    }

    const q = filter.search?.trim().toLowerCase() ?? '';

    return list.filter((c) => {
      const matchSearch =
        !q ||
        c.titulo.toLowerCase().includes(q) ||
        c.sede.toLowerCase().includes(q) ||
        c.municipio.toLowerCase().includes(q);
      const matchTipo = !filter.tipo || filter.tipo === 'Todos' || c.tipo === filter.tipo;
      const matchMunicipio =
        !filter.municipio ||
        filter.municipio === 'Todos' ||
        c.municipio === filter.municipio;
      const matchStatus =
        !filter.status || filter.status === 'todos' || c.status === filter.status;

      return matchSearch && matchTipo && matchMunicipio && matchStatus;
    });
  }

  private formatToday(): string {
    return new Date().toLocaleDateString('es-MX', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
}
