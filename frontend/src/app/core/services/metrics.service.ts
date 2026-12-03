import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, combineLatest, of } from 'rxjs';
import { delay, map, switchMap, take, tap } from 'rxjs/operators';
import {
  MOCK_CLINICAL_REQUIREMENTS,
  MOCK_FAQS,
  MOCK_IMPACT_STATS,
  MOCK_MUNICIPAL_BADGES,
  MUNICIPIOS_ZMG,
} from '../mocks';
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
import { CampaignsService } from './campaigns.service';
import { ModerationService } from './moderation.service';
import { SedesService } from './sedes.service';

@Injectable({
  providedIn: 'root',
})
export class MetricsService {
  private readonly campaignsService = inject(CampaignsService);
  private readonly sedesService = inject(SedesService);
  private readonly moderationService = inject(ModerationService);

  private readonly impactStatsSubject = new BehaviorSubject<ImpactStat[]>(
    structuredClone(MOCK_IMPACT_STATS),
  );
  private readonly requirementsSubject = new BehaviorSubject<ClinicalRequirement[]>(
    structuredClone(MOCK_CLINICAL_REQUIREMENTS),
  );
  private readonly faqsSubject = new BehaviorSubject<FaqItem[]>(structuredClone(MOCK_FAQS));
  private readonly newsletterSubject = new BehaviorSubject<NewsletterSubscription[]>([]);

  readonly impactStats$: Observable<ImpactStat[]> = this.impactStatsSubject.asObservable();
  readonly requirements$: Observable<ClinicalRequirement[]> =
    this.requirementsSubject.asObservable();
  readonly faqs$: Observable<FaqItem[]> = this.faqsSubject.asObservable();
  readonly newsletterSubscriptions$: Observable<NewsletterSubscription[]> =
    this.newsletterSubject.asObservable();

  readonly platformMetrics$: Observable<PlatformMetrics> = combineLatest([
    this.campaignsService.publicCampaigns$,
    this.sedesService.adminMetrics$,
    this.moderationService.moderationMetrics$,
    this.campaignsService.sedeMetrics$,
  ]).pipe(
    map(([publicCampaigns, adminMetrics, modMetrics, sedeMetrics]) => ({
      campanasPublicasActivas: publicCampaigns.length,
      sedesVerificadas: adminMetrics.aprobada,
      sedesPendientes: adminMetrics.pendiente,
      campanasEnRevision: modMetrics.reportada,
      municipiosCobertura: MUNICIPIOS_ZMG.length,
      inscripcionesTotales: sedeMetrics.totalInscritos,
    })),
  );

  /** Reads landing impact stats cards. */
  getImpactStats(): Observable<ImpactStat[]> {
    return of(structuredClone(this.impactStatsSubject.getValue())).pipe(delay(300));
  }

  /** Reads clinical pre-operative requirements cards. */
  getClinicalRequirements(): Observable<ClinicalRequirement[]> {
    return of(structuredClone(this.requirementsSubject.getValue())).pipe(delay(300));
  }

  /** Reads FAQ items for the landing accordion. */
  getFaqs(): Observable<FaqItem[]> {
    return of(structuredClone(this.faqsSubject.getValue())).pipe(delay(300));
  }

  /** Reads municipal badge codes shown in footer. */
  getMunicipalBadges(): Observable<string[]> {
    return of([...MOCK_MUNICIPAL_BADGES]).pipe(delay(300));
  }

  /** Reads Admin panel sede metrics snapshot. */
  getAdminSedeMetrics(): Observable<AdminSedeMetrics> {
    return this.sedesService.adminMetrics$.pipe(
      take(1),
      switchMap((snapshot) => of(snapshot).pipe(delay(300))),
    );
  }

  /** Reads Moderation panel metrics snapshot. */
  getModerationMetrics(): Observable<ModerationMetrics> {
    return this.moderationService.moderationMetrics$.pipe(
      take(1),
      switchMap((snapshot) => of(snapshot).pipe(delay(300))),
    );
  }

  /** Reads Sede campaign occupancy metrics snapshot. */
  getSedeCampaignMetrics(): Observable<SedeCampaignMetrics> {
    return this.campaignsService.sedeMetrics$.pipe(
      take(1),
      switchMap((snapshot) => of(snapshot).pipe(delay(300))),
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
