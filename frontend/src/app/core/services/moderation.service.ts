import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import { MOCK_AUDIT_CAMPAIGNS } from '../mocks';
import {
  AuditCampaign,
  CreateReportDto,
  ModerationFilter,
  ModerationMetrics,
} from '../models';
import { AuthService } from './auth.service';
import { CampaignsService } from './campaigns.service';

@Injectable({
  providedIn: 'root',
})
export class ModerationService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly campaignsService = inject(CampaignsService);
  private readonly apiUrl = 'http://localhost:5164/api/Moderacion';

  private readonly auditCampaignsSubject = new BehaviorSubject<AuditCampaign[]>([]);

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

  constructor() {
    if (this.authService.isAdmin()) {
      this.refreshAuditCampaigns().subscribe({
        error: () => this.useFallbackMocks(),
      });
    } else {
      this.auditCampaignsSubject.next(structuredClone(MOCK_AUDIT_CAMPAIGNS));
    }
  }

  refreshAuditCampaigns(): Observable<AuditCampaign[]> {
    return this.http.get<AuditCampaign[]>(`${this.apiUrl}/campanas`).pipe(
      tap((list) => this.auditCampaignsSubject.next(list)),
    );
  }

  /** Reads and filters moderation audit campaigns from MySQL (with fallback). */
  getAuditCampaigns(filter?: ModerationFilter): Observable<AuditCampaign[]> {
    if (!this.authService.isAdmin()) {
      return of(this.applyFilter(this.auditCampaignsSubject.getValue(), filter));
    }

    let params = new HttpParams();
    if (filter?.search?.trim()) params = params.set('search', filter.search.trim());
    if (filter?.tipo && filter.tipo !== 'Todos') params = params.set('tipo', filter.tipo);
    if (filter?.municipio && filter.municipio !== 'Todos') {
      params = params.set('municipio', filter.municipio);
    }
    if (filter?.status && filter.status !== 'todos') params = params.set('status', filter.status);

    // Refresh full list in subject for accurate sidebar/tab metrics when unfiltered
    if (!filter?.status || filter.status === 'todos') {
      return this.http.get<AuditCampaign[]>(`${this.apiUrl}/campanas`, { params }).pipe(
        tap((list) => {
          if (!filter?.search?.trim() && (!filter?.tipo || filter.tipo === 'Todos')) {
            this.auditCampaignsSubject.next(list);
          }
        }),
        catchError(() => of(this.applyFilter(this.auditCampaignsSubject.getValue(), filter))),
      );
    }

    return this.http.get<AuditCampaign[]>(`${this.apiUrl}/campanas`, { params }).pipe(
      catchError(() => of(this.applyFilter(this.auditCampaignsSubject.getValue(), filter))),
    );
  }

  /** Reads a single audit campaign by ID. */
  getAuditCampaignById(id: number): Observable<AuditCampaign | undefined> {
    return this.http
      .get<AuditCampaign>(`${this.apiUrl}/campanas/${id}`)
      .pipe(catchError(() => of(this.auditCampaignsSubject.getValue().find((c) => c.id === id))));
  }

  /** Toggles public visibility for an audited campaign in MySQL. */
  toggleVisibility(id: number, visiblePublico: boolean): Observable<AuditCampaign> {
    return this.http
      .patch<AuditCampaign>(`${this.apiUrl}/campanas/${id}/visibilidad`, { visiblePublico })
      .pipe(tap((updated) => this.syncUpdatedCampaign(updated)));
  }

  /** Edits title/description of an audited campaign in MySQL. */
  editCampaignContent(
    id: number,
    titulo: string,
    descripcion: string,
  ): Observable<AuditCampaign> {
    return this.http
      .put<AuditCampaign>(`${this.apiUrl}/campanas/${id}/contenido`, { titulo, descripcion })
      .pipe(tap((updated) => this.syncUpdatedCampaign(updated)));
  }

  /** Suspends a campaign and hides it from the public catalog. */
  suspendCampaign(id: number, motivo: string): Observable<AuditCampaign> {
    return this.http
      .patch<AuditCampaign>(`${this.apiUrl}/campanas/${id}/suspender`, { motivo })
      .pipe(tap((updated) => this.syncUpdatedCampaign(updated)));
  }

  /** Archives a campaign and removes it from the public catalog. */
  archiveCampaign(id: number, motivo: string): Observable<AuditCampaign> {
    return this.http
      .patch<AuditCampaign>(`${this.apiUrl}/campanas/${id}/archivar`, { motivo })
      .pipe(tap((updated) => this.syncUpdatedCampaign(updated)));
  }

  /** Reactivates a suspended/archived campaign and restores public visibility. */
  restoreCampaign(id: number): Observable<AuditCampaign> {
    return this.http
      .patch<AuditCampaign>(`${this.apiUrl}/campanas/${id}/reactivar`, {})
      .pipe(tap((updated) => this.syncUpdatedCampaign(updated)));
  }

  /** Submits a citizen report to MySQL (available publicly from Landing). */
  addCitizenReport(campaignId: number, dto: CreateReportDto): Observable<any> {
    return this.http
      .post<any>(`${this.apiUrl}/campanas/${campaignId}/reportes`, dto)
      .pipe(
        catchError((err) =>
          throwError(() => new Error(err?.error?.message || 'No se pudo enviar el reporte.')),
        ),
      );
  }

  private syncUpdatedCampaign(updated: AuditCampaign): void {
    const current = this.auditCampaignsSubject.getValue();
    const exists = current.some((c) => c.id === updated.id);
    const nextList = exists
      ? current.map((c) => (c.id === updated.id ? updated : c))
      : [updated, ...current];
    this.auditCampaignsSubject.next(nextList);
    this.campaignsService.loadFromBackend();
  }

  private useFallbackMocks(): void {
    if (this.auditCampaignsSubject.getValue().length === 0) {
      this.auditCampaignsSubject.next(structuredClone(MOCK_AUDIT_CAMPAIGNS));
    }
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
}
