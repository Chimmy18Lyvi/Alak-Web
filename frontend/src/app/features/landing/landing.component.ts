import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LANDING_IMAGES, MUNICIPIOS_ZMG } from '../../core/mocks';
import {
  BookingConfirmation,
  ClinicalRequirement,
  FaqItem,
  ImpactStat,
  PublicCampaign,
} from '../../core/models';
import { CampaignsService, MetricsService, SedesService } from '../../core/services';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="min-h-screen bg-cream">
      <!-- Navbar -->
      <header class="sticky top-0 z-50 bg-cream-light/95 backdrop-blur-md border-b border-border">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <div class="flex items-center justify-between h-16">
            <div class="flex items-center gap-2.5 shrink-0">
              <div
                class="w-9 h-9 rounded-xl bg-gradient-to-br from-terracotta to-coral flex items-center justify-center shadow-sm"
              >
                <span class="text-white text-sm">🐾</span>
              </div>
              <div>
                <span class="font-800 text-charcoal text-lg leading-none">Alak'</span>
                <p class="text-[9px] text-muted font-500 leading-none mt-0.5">
                  Salud Animal Comunitaria
                </p>
              </div>
            </div>

            <div class="hidden lg:flex items-center gap-2.5">
              <button
                type="button"
                (click)="showRegisterModal.set(true)"
                class="px-4 py-2 rounded-xl border-2 border-sage text-sage text-sm font-600 hover:bg-sage hover:text-white transition-colors cursor-pointer"
              >
                Publicar Sede
              </button>
            </div>
          </div>
        </div>
      </header>

      <!-- Hero -->
      <section class="max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-6 sm:pt-14 sm:pb-10">
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div class="space-y-6">
            <div
              class="inline-flex items-center gap-2 bg-cream-light border border-border rounded-full px-4 py-1.5 shadow-sm"
            >
              <span class="text-sm">📍</span>
              <span class="text-xs font-600 text-sage-mid">
                Jornadas en la Zona Metropolitana de Guadalajara
              </span>
            </div>

            <h1 class="text-3xl sm:text-4xl xl:text-5xl font-800 text-charcoal leading-[1.15]">
              Protege a tu perro o gato:
              <span class="text-terracotta">agenda su esterilización o vacuna</span>
              cerca de ti
            </h1>

            <p class="text-base text-charcoal-light leading-relaxed max-w-lg">
              Información centralizada de jornadas municipales y clínicas veterinarias verificadas.
              Campañas
              <strong class="font-600 text-charcoal">
                gratuitas y con cuotas de recuperación accesibles
              </strong>
              en Guadalajara, Zapopan, Tlaquepaque y más.
            </p>

            <!-- Search card -->
            <div class="bg-cream-light rounded-2xl border border-border shadow-lg p-5">
              <p class="text-[10px] font-700 text-muted uppercase tracking-widest mb-3">
                Buscar y agendar
              </p>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mb-3">
                <div>
                  <label class="text-[10px] font-600 text-muted block mb-1">Municipio</label>
                  <select
                    [(ngModel)]="filterMunicipio"
                    (ngModelChange)="applyFilters()"
                    class="w-full px-3 py-2 rounded-xl border border-border bg-cream text-xs text-charcoal font-500 focus:outline-none focus:ring-2 focus:ring-terracotta cursor-pointer"
                  >
                    @for (m of municipiosOptions(); track m) {
                      <option [value]="m">{{ m }}</option>
                    }
                  </select>
                </div>
                <div>
                  <label class="text-[10px] font-600 text-muted block mb-1">Servicio</label>
                  <select
                    [(ngModel)]="filterServicio"
                    (ngModelChange)="applyFilters()"
                    class="w-full px-3 py-2 rounded-xl border border-border bg-cream text-xs text-charcoal font-500 focus:outline-none focus:ring-2 focus:ring-terracotta cursor-pointer"
                  >
                    @for (s of serviciosOptions(); track s) {
                      <option [value]="s">{{ s }}</option>
                    }
                  </select>
                </div>
                <div>
                  <label class="text-[10px] font-600 text-muted block mb-1">Modalidad</label>
                  <select
                    [(ngModel)]="filterModalidad"
                    (ngModelChange)="applyFilters()"
                    class="w-full px-3 py-2 rounded-xl border border-border bg-cream text-xs text-charcoal font-500 focus:outline-none focus:ring-2 focus:ring-terracotta cursor-pointer"
                  >
                    @for (mod of modalidadesOptions(); track mod) {
                      <option [value]="mod">{{ mod }}</option>
                    }
                  </select>
                </div>
              </div>
              <button
                type="button"
                (click)="scrollTo('campanas')"
                class="w-full py-3 rounded-xl bg-terracotta text-white font-700 text-sm hover:bg-terracotta-dark transition-all cursor-pointer"
              >
                Buscar y Agendar Cita →
              </button>
              <p class="text-center text-[10px] text-muted mt-2">
                <span class="font-700 text-charcoal">{{ filteredCampaigns().length }}</span>
                campaña(s) encontrada(s)
              </p>
            </div>
          </div>

          <div class="relative hidden lg:block">
            <div class="relative rounded-3xl overflow-hidden shadow-2xl h-[480px]">
              <img
                [src]="images.hero"
                alt="Perro y gato juntos, mascotas saludables"
                class="w-full h-full object-cover"
              />
            </div>
            <div
              class="absolute -bottom-4 -left-4 bg-cream-light border border-border rounded-2xl shadow-xl px-5 py-3.5 flex items-center gap-3"
            >
              <div
                class="w-10 h-10 rounded-xl bg-sage-tint border border-sage-border flex items-center justify-center text-sage font-700"
              >
                ★
              </div>
              <div>
                <p class="font-700 text-charcoal text-sm">100% Sedes Verificadas</p>
                <p class="text-[10px] text-muted">con Cédula Oficial y protocolos sanitarios</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Stats -->
      <section class="py-6 sm:py-8">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
            @for (stat of impactStats(); track stat.label) {
              <div
                class="bg-cream-light rounded-2xl border border-border p-5 text-center hover:shadow-md transition-shadow"
              >
                <div class="text-2xl sm:text-3xl font-800 mb-1" [style.color]="stat.color">
                  {{ stat.val }}
                </div>
                <p class="text-xs text-muted font-500 leading-snug">{{ stat.label }}</p>
              </div>
            }
          </div>
        </div>
      </section>

      <!-- Campaign Directory -->
      <section id="campanas" class="py-10 sm:py-14">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <div class="flex items-end justify-between gap-4 mb-8 flex-wrap">
            <div>
              <p class="text-xs font-700 text-terracotta uppercase tracking-widest mb-1.5">
                Directorio de campañas
              </p>
              <h2 class="text-2xl sm:text-3xl font-800 text-charcoal">
                Campañas activas en la ZMG
              </h2>
            </div>
            <button
              type="button"
              (click)="resetFilters()"
              class="text-sm font-600 text-sage hover:underline cursor-pointer"
            >
              Ver todas →
            </button>
          </div>

          @if (loading()) {
            <p class="text-sm text-muted py-12 text-center">Cargando campañas disponibles...</p>
          } @else if (filteredCampaigns().length > 0) {
            <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
              @for (c of filteredCampaigns(); track c.id) {
                <article
                  class="bg-cream-light rounded-2xl border border-border overflow-hidden hover:shadow-xl transition-all duration-200 flex flex-col"
                >
                  <div class="relative h-44 bg-cream-surface overflow-hidden">
                    <img
                      [src]="c.img"
                      [alt]="c.imgAlt"
                      class="w-full h-full object-cover"
                      loading="lazy"
                    />
                    <div class="absolute top-3 left-3">
                      <span
                        class="text-[10px] font-700 text-sage-mid bg-cream-light/90 px-2.5 py-0.5 rounded-full uppercase tracking-wide"
                      >
                        {{ c.municipio }}
                      </span>
                    </div>
                    <div class="absolute top-3 right-3">
                      <span
                        class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-700 border"
                        [ngClass]="
                          c.priceColor === 'green'
                            ? 'bg-sage-soft text-sage border-sage-border'
                            : 'bg-terracotta-soft text-terracotta-text border-terracotta-border'
                        "
                      >
                        {{ c.priceLabel }}
                      </span>
                    </div>
                  </div>

                  <div class="p-5 flex flex-col gap-3 flex-1">
                    <div>
                      <h3 class="font-700 text-charcoal text-base leading-snug mb-1">
                        {{ c.title }}
                      </h3>
                      <p class="text-xs text-muted">
                        {{ c.organizer }}
                        @if (c.verified) {
                          <span class="text-sage font-700">✓</span>
                        }
                      </p>
                    </div>

                    <div class="space-y-1.5 text-xs text-charcoal-light">
                      <p>📍 {{ c.location }} — {{ c.address }}</p>
                      <p>🗓️ {{ c.date }} | {{ c.hours }}</p>
                    </div>

                    <div class="flex items-center gap-1.5">
                      <span
                        class="w-2 h-2 rounded-full shrink-0"
                        [ngClass]="{
                          'bg-sage-mid': c.availability.status === 'green',
                          'bg-amber-alert': c.availability.status === 'yellow',
                          'bg-muted': c.availability.status === 'open'
                        }"
                      ></span>
                      <span class="text-xs text-charcoal-light font-500">
                        {{ c.availability.label }}
                      </span>
                    </div>

                    <button
                      type="button"
                      (click)="openBooking(c)"
                      class="mt-auto w-full py-2.5 rounded-xl text-sm font-700 transition-all cursor-pointer"
                      [ngClass]="
                        c.btnStyle === 'primary'
                          ? 'bg-terracotta text-white hover:bg-terracotta-dark'
                          : 'border-2 border-sage text-sage hover:bg-sage hover:text-white'
                      "
                    >
                      {{ c.btnLabel }}
                    </button>
                  </div>
                </article>
              }
            </div>
          } @else {
            <div class="text-center py-14">
              <p class="font-700 text-charcoal mb-1">Sin resultados</p>
              <p class="text-sm text-muted mb-4">Prueba cambiando los filtros de búsqueda.</p>
              <button
                type="button"
                (click)="resetFilters()"
                class="px-5 py-2.5 rounded-xl bg-terracotta text-white text-sm font-600"
              >
                Ver todas las campañas
              </button>
            </div>
          }
        </div>
      </section>

      <!-- Requirements & FAQ -->
      <section id="requisitos" class="py-10 sm:py-14 bg-cream-light border-y border-border">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <div class="text-center mb-10">
            <p class="text-xs font-700 text-terracotta uppercase tracking-widest mb-1.5">
              Guía de preparación
            </p>
            <h2 class="text-2xl sm:text-3xl font-800 text-charcoal mb-2">
              Requisitos Clínicos Preoperatorios
            </h2>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
            @for (req of requirements(); track req.title) {
              <div class="bg-cream rounded-2xl border border-border p-5 text-center">
                <div class="text-4xl mb-3">{{ req.icon }}</div>
                <h3 class="font-700 text-charcoal text-sm mb-2">{{ req.title }}</h3>
                <p class="text-xs text-muted leading-relaxed">{{ req.desc }}</p>
              </div>
            }
          </div>

          <div class="max-w-2xl mx-auto space-y-2">
            <p class="text-xs font-700 text-muted uppercase tracking-widest mb-3 text-center">
              Preguntas frecuentes
            </p>
            @for (faq of faqs(); track faq.q; let idx = $index) {
              <div class="border border-border rounded-2xl overflow-hidden bg-cream-light">
                <button
                  type="button"
                  (click)="toggleFaq(idx)"
                  class="w-full flex items-center justify-between gap-4 p-4 text-left hover:bg-cream transition-colors cursor-pointer"
                >
                  <span class="font-600 text-charcoal text-sm">{{ faq.q }}</span>
                  <span class="text-muted text-xs">{{ openFaqIndex() === idx ? '▲' : '▼' }}</span>
                </button>
                <div
                  class="accordion-content"
                  [style.maxHeight]="openFaqIndex() === idx ? '300px' : '0px'"
                >
                  <div class="px-4 pb-4 text-sm text-charcoal-light leading-relaxed">
                    {{ faq.a }}
                  </div>
                </div>
              </div>
            }
          </div>
        </div>
      </section>

      <!-- Municipios -->
      <section class="py-10 sm:py-14">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <div class="text-center mb-8">
            <p class="text-xs font-700 text-terracotta uppercase tracking-widest mb-1.5">
              Cobertura ZMG
            </p>
            <h2 class="text-2xl sm:text-3xl font-800 text-charcoal">
              Sedes Verificadas por Municipio
            </h2>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
            @for (m of municipiosZmg; track m) {
              <button
                type="button"
                (click)="selectMunicipio(m)"
                class="rounded-2xl border p-4 text-center transition-all cursor-pointer"
                [ngClass]="
                  filterMunicipio === m
                    ? 'bg-sage border-sage text-white shadow-md'
                    : 'bg-cream-light border-border text-charcoal-light hover:border-sage-mid'
                "
              >
                <div class="text-2xl mb-1.5">🏛️</div>
                <p class="text-xs font-600 leading-snug">{{ m }}</p>
              </button>
            }
          </div>
        </div>
      </section>

      <!-- Quick Booking Modal -->
      @if (selectedCampaign(); as campaign) {
        <div
          class="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-charcoal/60 backdrop-blur-sm"
          (click)="closeBooking()"
        >
          <div
            class="bg-cream-light w-full max-w-md rounded-3xl border border-border shadow-2xl p-6 space-y-4"
            (click)="$event.stopPropagation()"
          >
            @if (bookingConfirmation(); as conf) {
              <div class="text-center space-y-3">
                <p class="text-3xl">🎉</p>
                <h3 class="font-800 text-charcoal text-xl">¡Cita apartada!</h3>
                <div class="bg-cream-surface rounded-2xl p-4 border border-border">
                  <p class="text-[10px] font-700 text-muted uppercase tracking-widest mb-1">
                    Folio digital
                  </p>
                  <p class="font-800 text-terracotta text-2xl">{{ conf.folio }}</p>
                </div>
                <p class="text-xs text-muted">
                  {{ conf.location }} · {{ conf.date }} — {{ conf.slot }}
                </p>
                <button
                  type="button"
                  (click)="closeBooking()"
                  class="w-full py-2.5 rounded-xl bg-sage text-white font-700 text-sm cursor-pointer"
                >
                  Listo, ¡nos vemos!
                </button>
              </div>
            } @else {
              <div class="flex items-start justify-between gap-2">
                <div>
                  <p class="text-[10px] font-700 text-terracotta uppercase tracking-widest">
                    Agendar cita
                  </p>
                  <h3 class="font-800 text-charcoal text-base">{{ campaign.title }}</h3>
                </div>
                <button
                  type="button"
                  (click)="closeBooking()"
                  class="w-8 h-8 rounded-full bg-cream-surface text-charcoal-light cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div class="grid grid-cols-4 gap-2">
                @for (slot of bookingSlots(); track slot) {
                  <button
                    type="button"
                    (click)="bookingSlot = slot"
                    class="py-2 rounded-xl text-xs font-600 border-2 cursor-pointer"
                    [ngClass]="
                      bookingSlot === slot
                        ? 'bg-terracotta border-terracotta text-white'
                        : 'bg-cream-light border-border text-charcoal-light'
                    "
                  >
                    {{ slot }}
                  </button>
                }
              </div>

              <input
                [(ngModel)]="bookingPetName"
                placeholder="Nombre de tu mascota"
                class="w-full px-3.5 py-2.5 rounded-xl border border-border bg-cream text-sm"
              />
              <div class="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  (click)="bookingPetSpecies = 'Perro 🐶'"
                  class="py-2 rounded-xl text-sm font-600 border-2 cursor-pointer"
                  [ngClass]="
                    bookingPetSpecies === 'Perro 🐶'
                      ? 'bg-sage border-sage text-white'
                      : 'border-border'
                  "
                >
                  Perro 🐶
                </button>
                <button
                  type="button"
                  (click)="bookingPetSpecies = 'Gato 🐱'"
                  class="py-2 rounded-xl text-sm font-600 border-2 cursor-pointer"
                  [ngClass]="
                    bookingPetSpecies === 'Gato 🐱'
                      ? 'bg-sage border-sage text-white'
                      : 'border-border'
                  "
                >
                  Gato 🐱
                </button>
              </div>

              <button
                type="button"
                [disabled]="!bookingSlot || !bookingPetName || !bookingPetSpecies"
                (click)="confirmBooking(campaign)"
                class="w-full py-2.5 rounded-xl bg-sage text-white font-700 text-sm disabled:opacity-40 cursor-pointer"
              >
                Confirmar y obtener folio 🎉
              </button>
            }
          </div>
        </div>
      }

      <!-- Quick Sede Register Modal -->
      @if (showRegisterModal()) {
        <div
          class="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-charcoal/60 backdrop-blur-sm"
          (click)="closeRegisterModal()"
        >
          <div
            class="bg-cream-light w-full max-w-md rounded-3xl border border-border shadow-2xl p-6 space-y-3"
            (click)="$event.stopPropagation()"
          >
            <div class="flex items-center justify-between">
              <div>
                <p class="text-[10px] font-700 text-terracotta uppercase tracking-widest">
                  Registro de sede
                </p>
                <h3 class="font-800 text-charcoal text-lg">Publicar Sede</h3>
              </div>
              <button
                type="button"
                (click)="closeRegisterModal()"
                class="w-8 h-8 rounded-full bg-cream-surface cursor-pointer"
              >
                ✕
              </button>
            </div>

            @if (sedeRegistered()) {
              <div class="text-center py-4 space-y-3">
                <p class="text-sm text-sage font-700">
                  ¡Solicitud registrada en la base de datos!
                </p>
                <p class="text-xs text-muted">
                  Tu sede quedó con estado <strong>PENDIENTE</strong> para revisión documental.
                </p>
                <button
                  type="button"
                  (click)="closeRegisterModal()"
                  class="w-full py-2.5 rounded-xl bg-sage text-white font-700 text-sm cursor-pointer"
                >
                  Entendido
                </button>
              </div>
            } @else {
              <input
                [(ngModel)]="registerOrgName"
                placeholder="Nombre de la clínica u organización *"
                class="w-full px-3.5 py-2.5 rounded-xl border border-border bg-cream text-sm"
              />

              <select
                [(ngModel)]="registerTipoSede"
                class="w-full px-3.5 py-2.5 rounded-xl border border-border bg-cream text-sm text-charcoal"
              >
                <option value="CLINICA_PARTICULAR">Clínica Particular</option>
                <option value="ORGANIZACION_CIVIL">Organización Civil (AC)</option>
                <option value="DEPENDENCIA_GOBIERNO">Dependencia de Gobierno</option>
              </select>

              <select
                [(ngModel)]="registerIdMunicipio"
                class="w-full px-3.5 py-2.5 rounded-xl border border-border bg-cream text-sm text-charcoal"
              >
                <option [ngValue]="1">Guadalajara</option>
                <option [ngValue]="2">Zapopan</option>
                <option [ngValue]="3">San Pedro Tlaquepaque</option>
                <option [ngValue]="4">Tonalá</option>
                <option [ngValue]="5">Tlajomulco de Zúñiga</option>
                <option [ngValue]="6">El Salto</option>
              </select>

              <input
                [(ngModel)]="registerPhone"
                type="tel"
                maxlength="15"
                placeholder="Teléfono de contacto (10 dígitos) *"
                class="w-full px-3.5 py-2.5 rounded-xl border border-border bg-cream text-sm"
              />

              <input
                [(ngModel)]="registerEmail"
                type="email"
                placeholder="correo@clinica.mx *"
                class="w-full px-3.5 py-2.5 rounded-xl border border-border bg-cream text-sm"
              />

              <input
                [(ngModel)]="registerCedula"
                maxlength="20"
                placeholder="Cédula profesional (opcional)"
                class="w-full px-3.5 py-2.5 rounded-xl border border-border bg-cream text-sm"
              />

              @if (registerError()) {
                <p class="text-xs text-terracotta font-600">{{ registerError() }}</p>
              }

              <button
                type="button"
                [disabled]="submittingSede() || !registerOrgName || !registerPhone || !registerEmail"
                (click)="submitSedeRegistration()"
                class="w-full py-2.5 rounded-xl bg-terracotta text-white font-700 text-sm disabled:opacity-40 cursor-pointer"
              >
                {{ submittingSede() ? 'Guardando...' : 'Enviar solicitud' }}
              </button>
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class LandingComponent implements OnInit {
  private readonly campaignsService = inject(CampaignsService);
  private readonly metricsService = inject(MetricsService);
  private readonly sedesService = inject(SedesService);

  readonly images = LANDING_IMAGES;
  readonly municipiosZmg = MUNICIPIOS_ZMG;

  readonly filteredCampaigns = signal<PublicCampaign[]>([]);
  readonly impactStats = signal<ImpactStat[]>([]);
  readonly requirements = signal<ClinicalRequirement[]>([]);
  readonly faqs = signal<FaqItem[]>([]);
  readonly municipiosOptions = signal<string[]>([]);
  readonly serviciosOptions = signal<string[]>([]);
  readonly modalidadesOptions = signal<string[]>([]);
  readonly bookingSlots = signal<string[]>([]);
  readonly loading = signal<boolean>(true);
  readonly openFaqIndex = signal<number | null>(null);

  readonly selectedCampaign = signal<PublicCampaign | null>(null);
  readonly bookingConfirmation = signal<BookingConfirmation | null>(null);
  readonly showRegisterModal = signal<boolean>(false);
  readonly sedeRegistered = signal<boolean>(false);
  readonly submittingSede = signal<boolean>(false);
  readonly registerError = signal<string>('');

  filterMunicipio = 'Todos los municipios';
  filterServicio = 'Todos los servicios';
  filterModalidad = 'Todas las modalidades';

  bookingSlot = '';
  bookingPetName = '';
  bookingPetSpecies = '';

  registerOrgName = '';
  registerTipoSede: 'ORGANIZACION_CIVIL' | 'CLINICA_PARTICULAR' | 'DEPENDENCIA_GOBIERNO' =
    'CLINICA_PARTICULAR';
  registerIdMunicipio = 1;
  registerPhone = '';
  registerEmail = '';
  registerCedula = '';

  private readonly municipiosMap: Record<number, string> = {
    1: 'Guadalajara',
    2: 'Zapopan',
    3: 'San Pedro Tlaquepaque',
    4: 'Tonalá',
    5: 'Tlajomulco de Zúñiga',
    6: 'El Salto',
  };

  ngOnInit(): void {
    this.campaignsService.getCatalogOptions().subscribe((opts) => {
      this.municipiosOptions.set(opts.municipios);
      this.serviciosOptions.set(opts.servicios);
      this.modalidadesOptions.set(opts.modalidades);
      this.bookingSlots.set(opts.slots);
    });

    this.metricsService.getImpactStats().subscribe((stats) => this.impactStats.set(stats));
    this.metricsService.getClinicalRequirements().subscribe((reqs) => this.requirements.set(reqs));
    this.metricsService.getFaqs().subscribe((items) => this.faqs.set(items));

    this.applyFilters();
  }

  applyFilters(): void {
    this.loading.set(true);
    this.campaignsService
      .getPublicCampaigns({
        municipio: this.filterMunicipio,
        servicio: this.filterServicio,
        modalidad: this.filterModalidad,
      })
      .subscribe((list) => {
        this.filteredCampaigns.set(list);
        this.loading.set(false);
      });
  }

  resetFilters(): void {
    this.filterMunicipio = 'Todos los municipios';
    this.filterServicio = 'Todos los servicios';
    this.filterModalidad = 'Todas las modalidades';
    this.applyFilters();
  }

  selectMunicipio(municipio: string): void {
    this.filterMunicipio = municipio;
    this.applyFilters();
    this.scrollTo('campanas');
  }

  toggleFaq(index: number): void {
    this.openFaqIndex.set(this.openFaqIndex() === index ? null : index);
  }

  openBooking(campaign: PublicCampaign): void {
    this.selectedCampaign.set(campaign);
    this.bookingConfirmation.set(null);
    this.bookingSlot = '';
    this.bookingPetName = '';
    this.bookingPetSpecies = '';
  }

  closeBooking(): void {
    this.selectedCampaign.set(null);
    this.bookingConfirmation.set(null);
  }

  confirmBooking(campaign: PublicCampaign): void {
    this.campaignsService
      .bookAppointment({
        campaignId: campaign.id,
        slot: this.bookingSlot,
        pet: {
          name: this.bookingPetName,
          species: this.bookingPetSpecies,
          age: '',
          weight: '',
        },
        checks: { fasting: true, healthy: true },
      })
      .subscribe((conf) => this.bookingConfirmation.set(conf));
  }

  closeRegisterModal(): void {
    this.showRegisterModal.set(false);
    this.sedeRegistered.set(false);
    this.registerError.set('');
  }

  submitSedeRegistration(): void {
    this.submittingSede.set(true);
    this.registerError.set('');

    this.sedesService
      .registrarSedeReal(
        {
          idMunicipio: Number(this.registerIdMunicipio),
          denominacion: this.registerOrgName,
          tipoSede: this.registerTipoSede,
          telefono: this.registerPhone,
          correoOficial: this.registerEmail,
          cedulaProfesional: this.registerCedula,
        },
        this.municipiosMap[Number(this.registerIdMunicipio)] ?? 'Guadalajara',
        this.registerOrgName,
      )
      .subscribe({
        next: () => {
          this.submittingSede.set(false);
          this.sedeRegistered.set(true);
          this.registerOrgName = '';
          this.registerPhone = '';
          this.registerEmail = '';
          this.registerCedula = '';
        },
        error: (err) => {
          this.submittingSede.set(false);
          this.registerError.set(
            err?.error?.message ??
              'No se pudo conectar con el servidor. Verifica que la API .NET esté encendida.',
          );
        },
      });
  }

  scrollTo(id: string): void {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}