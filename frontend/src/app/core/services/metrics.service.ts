import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, combineLatest, of } from 'rxjs';
import { catchError, delay, map, switchMap, take, tap } from 'rxjs/operators';
import { CLINICAL_REQUIREMENTS, FAQS } from '../constants';
import {
  AdminSedeMetrics,
  ClinicalRequirement,
  FaqItem,
  ImpactStat,
  ModerationMetrics,
  NewsletterSubscription,
  PlatformMetrics,
  SedeCampaignMetrics,
} from '../models';
import { environment } from '../../../environments/environment';
import { CampaignsService } from './campaigns.service';
import { ModerationService } from './moderation.service';
import { SedesService } from './sedes.service';

@Injectable({
  providedIn: 'root',
})
export class MetricsService {
  private readonly http = inject(HttpClient);
  private readonly campaignsService = inject(CampaignsService);
  private readonly sedesService = inject(SedesService);
  private readonly moderationService = inject(ModerationService);
  private readonly apiUrl = `${environment.apiBaseUrl}/Metricas`;

  private readonly impactStatsSubject = new BehaviorSubject<ImpactStat[]>([]);
  private readonly requirementsSubject = new BehaviorSubject<ClinicalRequirement[]>(
    structuredClone(CLINICAL_REQUIREMENTS),
  );
  private readonly faqsSubject = new BehaviorSubject<FaqItem[]>(structuredClone(FAQS));
  private readonly newsletterSubject = new BehaviorSubject<NewsletterSubscription[]>([]);

  readonly impactStats$: Observable<ImpactStat[]> = this.impactStatsSubject.asObservable();
  readonly requirements$: Observable<ClinicalRequirement[]> =
    this.requirementsSubject.asObservable();
  readonly faqs$: Observable<FaqItem[]> = this.faqsSubject.asObservable();
  readonly newsletterSubscriptions$: Observable<NewsletterSubscription[]> =
    this.newsletterSubject.asObservable();

  readonly platformMetrics$: Observable<PlatformMetrics> = combineLatest([
    this.campaignsService.publicCampaigns$,
    this.campaignsService.municipios$,
    this.sedesService.adminMetrics$,
    this.moderationService.moderationMetrics$,
    this.campaignsService.sedeMetrics$,
  ]).pipe(
    map(([publicCampaigns, municipios, adminMetrics, modMetrics, sedeMetrics]) => ({
      campanasPublicasActivas: publicCampaigns.length,
      sedesVerificadas: adminMetrics.aprobada,
      sedesPendientes: adminMetrics.pendiente,
      campanasEnRevision: modMetrics.reportada,
      municipiosCobertura: municipios.filter((m) => m !== 'Todos los municipios').length,
      inscripcionesTotales: sedeMetrics.totalInscritos,
    })),
  );

  /** Fetches landing impact stats from GET /api/Metricas/impacto. */
  getImpactStats(): Observable<ImpactStat[]> {
    return this.http.get<ImpactStat[]>(`${this.apiUrl}/impacto`).pipe(
      tap((stats) => this.impactStatsSubject.next(stats)),
      catchError((err) => {
        console.warn('No se pudieron cargar las métricas de impacto:', err?.message);
        return of(this.impactStatsSubject.getValue());
      }),
    );
  }

  /** Reads static clinical pre-operative requirements cards. */
  getClinicalRequirements(): Observable<ClinicalRequirement[]> {
    return of(structuredClone(this.requirementsSubject.getValue()));
  }

  /** Reads static FAQ items for the landing accordion. */
  getFaqs(): Observable<FaqItem[]> {
    return of(structuredClone(this.faqsSubject.getValue()));
  }

  /** Derives municipality list from API-backed municipios$. */
  getMunicipalBadges(): Observable<string[]> {
    return this.campaignsService.municipios$.pipe(
      map((list) => list.filter((m) => m !== 'Todos los municipios')),
    );
  }

  /** Reads Admin panel sede metrics snapshot. */
  getAdminSedeMetrics(): Observable<AdminSedeMetrics> {
    return this.sedesService.adminMetrics$.pipe(
      take(1),
      switchMap((snapshot) => of(snapshot)),
    );
  }

  /** Reads Moderation panel metrics snapshot. */
  getModerationMetrics(): Observable<ModerationMetrics> {
    return this.moderationService.moderationMetrics$.pipe(
      take(1),
      switchMap((snapshot) => of(snapshot)),
    );
  }

  /** Reads Sede campaign occupancy metrics snapshot. */
  getSedeCampaignMetrics(): Observable<SedeCampaignMetrics> {
    return this.campaignsService.sedeMetrics$.pipe(
      take(1),
      switchMap((snapshot) => of(snapshot)),
    );
  }

  /** Simulates subscribing to campaign alerts by municipality. */
  subscribeNewsletter(email: string, municipio: string): Observable<NewsletterSubscription> {
    const record: NewsletterSubscription = {
      email: email.trim(),
      municipio,
      subscribedAt: new Date().toISOString(),
    };

    return of(record).pipe(
      delay(300),
      tap((saved) => {
        const current = this.newsletterSubject.getValue();
        this.newsletterSubject.next([saved, ...current]);
      }),
    );
  }
}
