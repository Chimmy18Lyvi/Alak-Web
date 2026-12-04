import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  MUNICIPIOS_ZMG,
  REQUISITOS_OPCIONES_SEDE,
  TIPOS_SERVICIO_SEDE,
} from '../../core/mocks';
import { SedeCampaign, SedeCampaignMetrics } from '../../core/models';
import { CampaignsService } from '../../core/services';

@Component({
  selector: 'app-sede-panel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="flex h-screen bg-cream overflow-hidden">
      <!-- Sidebar -->
      <aside class="w-56 shrink-0 bg-charcoal flex flex-col">
        <div class="px-5 py-5 border-b border-white/10">
          <div class="flex items-center gap-2.5 mb-3">
            <div
              class="w-8 h-8 rounded-lg bg-gradient-to-br from-terracotta to-coral flex items-center justify-center text-white text-xs"
            >
              🐾
            </div>
            <div>
              <p class="font-800 text-white text-sm">Alak'</p>
              <p class="text-[9px] text-white/40 font-500">Panel de Sede</p>
            </div>
          </div>
          <div
            class="flex items-center gap-1.5 bg-sage-tint/15 border border-sage-mid/40 rounded-xl px-2.5 py-1.5"
          >
            <span class="text-[10px] font-600 text-sage-light">★ Sede Verificada / Activa</span>
          </div>
        </div>

        <nav class="flex-1 px-3 py-4 space-y-1.5">
          <button
            type="button"
            (click)="activeTab.set('activas')"
            class="w-full px-3 py-2.5 rounded-xl text-xs font-600 flex justify-between cursor-pointer transition-colors"
            [ngClass]="
              activeTab() !== 'folios'
                ? 'bg-terracotta text-white'
                : 'text-white/70 hover:bg-white/10'
            "
          >
            <span>Mis Campañas</span>
            <span class="bg-white/20 px-1.5 py-0.5 rounded-full text-[10px]">
              {{ metrics().activas }}
            </span>
          </button>

          <button
            type="button"
            (click)="activeTab.set('folios')"
            class="w-full px-3 py-2.5 rounded-xl text-xs font-600 flex justify-between cursor-pointer transition-colors"
            [ngClass]="
              activeTab() === 'folios'
                ? 'bg-terracotta text-white'
                : 'text-white/70 hover:bg-white/10'
            "
          >
            <span>Validar Folios</span>
            <span class="text-[10px]">🎟️</span>
          </button>
        </nav>

        <div class="px-4 py-4 border-t border-white/10">
          <p class="text-white text-xs font-600">Clínica Patitas</p>
          <p class="text-white/40 text-[9px]">sede&#64;patitas.mx</p>
        </div>
      </aside>

      <!-- Main -->
      <div class="flex-1 flex flex-col min-w-0">
        <header
          class="bg-cream-light border-b border-border px-6 py-3.5 flex items-center justify-between shrink-0"
        >
          <div>
            <h1 class="font-800 text-charcoal text-lg">Gestión de Campañas y Citas</h1>
            <p class="text-xs text-muted">Publica jornadas de salud animal y valida folios de asistencia</p>
          </div>
          <div class="flex items-center gap-3 text-xs text-muted">
            <span>
              <strong class="text-sage font-700">{{ metrics().activas }}</strong> activa(s)
            </span>
            <span class="text-border">|</span>
            <span>
              <strong class="text-charcoal font-700">{{ metrics().totalInscritos }}</strong> cita(s)
            </span>
          </div>
        </header>

        <!-- Tabs -->
        <div class="bg-cream-light border-b border-border px-6 flex gap-0">
          <button
            type="button"
            (click)="activeTab.set('nueva')"
            class="px-5 py-3 text-sm font-600 border-b-2 transition-all cursor-pointer"
            [ngClass]="
              activeTab() === 'nueva'
                ? 'border-terracotta text-terracotta'
                : 'border-transparent text-muted hover:text-charcoal-light'
            "
          >
            + Nueva campaña
          </button>
          <button
            type="button"
            (click)="activeTab.set('activas')"
            class="px-5 py-3 text-sm font-600 border-b-2 transition-all cursor-pointer"
            [ngClass]="
              activeTab() === 'activas'
                ? 'border-terracotta text-terracotta'
                : 'border-transparent text-muted hover:text-charcoal-light'
            "
          >
            Campañas activas ({{ campaigns().length }})
          </button>
          <button
            type="button"
            (click)="activeTab.set('folios')"
            class="px-5 py-3 text-sm font-600 border-b-2 transition-all cursor-pointer"
            [ngClass]="
              activeTab() === 'folios'
                ? 'border-terracotta text-terracotta'
                : 'border-transparent text-muted hover:text-charcoal-light'
            "
          >
            Validar Folio
          </button>
        </div>

        <div class="flex-1 overflow-auto p-6">
          @if (activeTab() === 'nueva') {
            <div class="max-w-2xl space-y-4 bg-cream-light p-6 rounded-2xl border border-border">
              @if (saveError()) {
                <div class="p-3 rounded-xl bg-danger-soft text-danger text-xs font-600 border border-danger-border">
                  {{ saveError() }}
                </div>
              }

              <div>
                <label class="block text-xs font-600 text-charcoal-light mb-1">
                  Título de la campaña *
                </label>
                <input
                  [(ngModel)]="formTitle"
                  placeholder="Ej. Jornada de Esterilización Canina y Felina"
                  class="w-full px-3.5 py-2.5 rounded-xl border border-border bg-cream text-sm"
                />
              </div>

              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-600 text-charcoal-light mb-1">
                    Tipo de servicio *
                  </label>
                  <select
                    [(ngModel)]="formTipo"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-border bg-cream text-sm"
                  >
                    <option value="">Seleccionar...</option>
                    @for (t of tiposServicio; track t) {
                      <option [value]="t">{{ t }}</option>
                    }
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-600 text-charcoal-light mb-1">
                    Municipio *
                  </label>
                  <select
                    [(ngModel)]="formMunicipio"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-border bg-cream text-sm"
                  >
                    <option value="">Seleccionar...</option>
                    @for (m of municipios; track m) {
                      <option [value]="m">{{ m }}</option>
                    }
                  </select>
                </div>
              </div>

              <div class="grid grid-cols-3 gap-3">
                <div class="col-span-2">
                  <label class="block text-xs font-600 text-charcoal-light mb-1">
                    Ubicación física *
                  </label>
                  <input
                    [(ngModel)]="formDireccion"
                    placeholder="Nombre del lugar, calle, número, colonia"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-border bg-cream text-sm"
                  />
                </div>
                <div>
                  <label class="block text-xs font-600 text-charcoal-light mb-1">
                    Cupo máximo *
                  </label>
                  <input
                    type="number"
                    min="1"
                    [(ngModel)]="formCupo"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-border bg-cream text-sm"
                  />
                </div>
              </div>

              <div class="grid grid-cols-3 gap-3">
                <div>
                  <label class="block text-xs font-600 text-charcoal-light mb-1">Fecha *</label>
                  <input
                    type="date"
                    [(ngModel)]="formFecha"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-border bg-cream text-sm"
                  />
                </div>
                <div>
                  <label class="block text-xs font-600 text-charcoal-light mb-1">
                    Hora inicio
                  </label>
                  <input
                    type="time"
                    [(ngModel)]="formHoraInicio"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-border bg-cream text-sm"
                  />
                </div>
                <div>
                  <label class="block text-xs font-600 text-charcoal-light mb-1">Hora fin</label>
                  <input
                    type="time"
                    [(ngModel)]="formHoraFin"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-border bg-cream text-sm"
                  />
                </div>
              </div>

              <div>
                <label class="block text-xs font-600 text-charcoal-light mb-1.5">
                  Requisitos para la mascota
                </label>
                <div class="flex flex-wrap gap-2">
                  @for (req of requisitosOpciones; track req) {
                    <button
                      type="button"
                      (click)="toggleReq(req)"
                      class="px-3 py-1.5 rounded-xl text-xs font-600 border cursor-pointer"
                      [ngClass]="
                        formRequisitos.includes(req)
                          ? 'border-terracotta bg-terracotta-tint text-terracotta-text'
                          : 'border-border bg-cream-light text-charcoal-light'
                      "
                    >
                      {{ req }}
                    </button>
                  }
                </div>
              </div>

              <div class="flex gap-3 pt-2 border-t border-border">
                <button
                  type="button"
                  [disabled]="!formTitle || !formTipo || !formMunicipio || !formFecha || saving()"
                  (click)="saveCampaign()"
                  class="w-full py-2.5 rounded-xl bg-terracotta text-white text-sm font-700 disabled:opacity-40 cursor-pointer"
                >
                  {{ saving() ? 'Publicando en MySQL...' : 'Publicar campaña →' }}
                </button>
              </div>
            </div>
          } @else if (activeTab() === 'activas') {
            <div class="space-y-4">
              @for (c of campaigns(); track c.id) {
                <div class="bg-cream-light rounded-2xl border border-border p-5 space-y-3">
                  <div class="flex items-start justify-between gap-4 flex-wrap">
                    <div>
                      <div class="flex items-center gap-2 mb-1">
                        <span class="px-2.5 py-0.5 rounded-full text-[10px] font-700 border border-border uppercase">
                          {{ c.status }}
                        </span>
                        <span class="text-[10px] font-600 text-sage-mid bg-sage-tint px-2 py-0.5 rounded-full">
                          {{ c.municipio }}
                        </span>
                      </div>
                      <h3 class="font-700 text-charcoal text-base">{{ c.title }}</h3>
                      <p class="text-xs text-muted">📍 {{ c.direccion }}</p>
                    </div>

                    <button
                      type="button"
                      (click)="toggleCupo(c.id)"
                      class="px-3 py-1.5 rounded-xl text-xs font-700 border cursor-pointer"
                      [ngClass]="
                        c.cupoLleno
                          ? 'bg-danger-soft text-danger border-danger-border'
                          : 'bg-cream text-charcoal-light border-border'
                      "
                    >
                      {{ c.cupoLleno ? '✕ Cupo lleno (clic para abrir)' : 'Cupo disponible' }}
                    </button>
                  </div>

                  <div class="flex items-center justify-between text-xs text-charcoal-light">
                    <span>🗓 {{ c.fecha }} · 🕐 {{ c.horaInicio }} – {{ c.horaFin }}</span>
                    <span class="font-600 text-sage">
                      {{ c.inscritos }}/{{ c.total }} inscritos ({{ c.total - c.inscritos }} libres)
                    </span>
                  </div>
                </div>
              }
            </div>
          } @else {
            <!-- Buscador y validador de folios -->
            <div class="max-w-xl space-y-4 bg-cream-light p-6 rounded-2xl border border-border">
              <div>
                <h2 class="font-700 text-charcoal text-base">Validación de Folio de Cita</h2>
                <p class="text-xs text-muted">
                  Ingresa el folio presentado por el tutor (ej. ALAK-GDL-2026-XXXX)
                </p>
              </div>

              <div class="flex gap-2">
                <input
                  [(ngModel)]="folioQuery"
                  (keyup.enter)="buscarFolio()"
                  placeholder="ALAK-GDL-2026-0000"
                  class="flex-1 px-3.5 py-2.5 rounded-xl border border-border bg-cream text-sm font-mono uppercase"
                />
                <button
                  type="button"
                  (click)="buscarFolio()"
                  [disabled]="!folioQuery.trim() || searchingFolio()"
                  class="px-5 py-2.5 rounded-xl bg-terracotta text-white text-sm font-700 disabled:opacity-40 cursor-pointer"
                >
                  {{ searchingFolio() ? 'Buscando...' : 'Buscar' }}
                </button>
              </div>

              @if (folioError()) {
                <div class="p-3 rounded-xl bg-danger-soft text-danger text-xs font-600 border border-danger-border">
                  {{ folioError() }}
                </div>
              }

              @if (folioResult(); as cita) {
                <div class="p-4 rounded-xl bg-cream border border-border space-y-3">
                  <div class="flex items-center justify-between">
                    <span class="font-mono font-800 text-sm text-charcoal">{{ cita.folio }}</span>
                    <span
                      class="px-2.5 py-0.5 rounded-full text-[11px] font-700"
                      [ngClass]="{
                        'bg-sage-tint text-sage': cita.estado === 'CONFIRMADA' || cita.estado === 'ATENDIDA',
                        'bg-danger-soft text-danger': cita.estado === 'CANCELADA' || cita.estado === 'NO_ASISTIO'
                      }"
                    >
                      {{ cita.estado }}
                    </span>
                  </div>

                  <div class="text-xs text-charcoal-light space-y-1">
                    <p><strong>Campaña:</strong> {{ cita.campana }} ({{ cita.fechaCampana }})</p>
                    <p>
                      <strong>Mascota:</strong> {{ cita.mascota?.nombre }} ·
                      {{ cita.mascota?.especie }} ({{ cita.mascota?.edadMeses }} meses,
                      {{ cita.mascota?.pesoKg }} kg)
                    </p>
                    <p><strong>Tutor:</strong> {{ cita.tutor }}</p>
                    <p>
                      <strong>Compromiso de ayuno:</strong>
                      {{ cita.aceptaCompromisoAyuno ? 'Sí aceptado' : 'No confirmado' }}
                    </p>
                  </div>

                  @if (cita.estado === 'CONFIRMADA') {
                    <div class="flex gap-2 pt-2 border-t border-border">
                      <button
                        type="button"
                        (click)="cambiarEstadoFolio('ATENDIDA')"
                        class="flex-1 py-2 rounded-xl bg-sage text-white text-xs font-700 cursor-pointer"
                      >
                        ✓ Marcar como Atendida
                      </button>
                      <button
                        type="button"
                        (click)="cambiarEstadoFolio('CANCELADA')"
                        class="flex-1 py-2 rounded-xl border border-danger-border bg-danger-soft text-danger text-xs font-700 cursor-pointer"
                      >
                        ✕ Cancelar y liberar cupo
                      </button>
                    </div>
                  }
                </div>
              }
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class SedePanelComponent implements OnInit {
  private readonly campaignsService = inject(CampaignsService);

  readonly activeTab = signal<'nueva' | 'activas' | 'folios'>('activas');
  readonly campaigns = signal<SedeCampaign[]>([]);
  readonly saving = signal(false);
  readonly saveError = signal('');

  readonly metrics = signal<SedeCampaignMetrics>({
    activas: 0,
    borradores: 0,
    finalizadas: 0,
    total: 0,
    totalInscritos: 0,
    capacidadTotal: 0,
    ocupacionPorcentaje: 0,
  });

  readonly tiposServicio = TIPOS_SERVICIO_SEDE;
  readonly municipios = MUNICIPIOS_ZMG;
  readonly requisitosOpciones = REQUISITOS_OPCIONES_SEDE;

  formTitle = '';
  formTipo = '';
  formMunicipio = '';
  formDireccion = '';
  formFecha = '';
  formHoraInicio = '09:00';
  formHoraFin = '13:00';
  formCupo = 40;
  formRequisitos: string[] = [];

  // Buscador de folios
  folioQuery = '';
  readonly searchingFolio = signal(false);
  readonly folioError = signal('');
  readonly folioResult = signal<any | null>(null);

  ngOnInit(): void {
    this.campaignsService.sedeMetrics$.subscribe((m) => this.metrics.set(m));
    this.campaignsService.sedeCampaigns$.subscribe((list) => this.campaigns.set(list));
    this.campaignsService.loadFromBackend();
  }

  toggleReq(req: string): void {
    this.formRequisitos = this.formRequisitos.includes(req)
      ? this.formRequisitos.filter((r) => r !== req)
      : [...this.formRequisitos, req];
  }

  saveCampaign(): void {
    this.saving.set(true);
    this.saveError.set('');

    this.campaignsService
      .createSedeCampaign({
        title: this.formTitle,
        tipo: this.formTipo,
        municipio: this.formMunicipio,
        direccion: this.formDireccion,
        fecha: this.formFecha,
        horaInicio: this.formHoraInicio,
        horaFin: this.formHoraFin,
        costo: 'gratuito',
        cuota: '',
        total: this.formCupo,
        requisitos: this.formRequisitos,
        asDraft: false,
      })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.formTitle = '';
          this.formDireccion = '';
          this.formRequisitos = [];
          this.activeTab.set('activas');
        },
        error: (err) => {
          this.saving.set(false);
          this.saveError.set(err.error || 'No se pudo guardar la campaña en MySQL.');
        },
      });
  }

  toggleCupo(id: number): void {
    this.campaignsService.toggleSedeCampaignCupo(id).subscribe();
  }

  buscarFolio(): void {
    if (!this.folioQuery.trim()) return;
    this.searchingFolio.set(true);
    this.folioError.set('');
    this.folioResult.set(null);

    this.campaignsService.getFolioDetalle(this.folioQuery).subscribe({
      next: (res) => {
        this.searchingFolio.set(false);
        this.folioResult.set(res);
      },
      error: () => {
        this.searchingFolio.set(false);
        this.folioError.set('No se encontró ninguna cita registrada con ese folio.');
      },
    });
  }

  cambiarEstadoFolio(estado: 'ATENDIDA' | 'CANCELADA'): void {
    const actual = this.folioResult();
    if (!actual?.folio) return;

    this.campaignsService.updateCitaEstado(actual.folio, estado).subscribe({
      next: (res) => {
        this.folioResult.set({ ...actual, estado: res.estado });
      },
    });
  }
}