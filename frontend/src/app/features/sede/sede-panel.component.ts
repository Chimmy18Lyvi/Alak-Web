import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  MUNICIPIOS_ZMG,
  REQUISITOS_OPCIONES_SEDE,
  TIPOS_SERVICIO_SEDE,
} from '../../core/mocks';
import { Sede, SedeCampaign, SedeCampaignMetrics } from '../../core/models';
import { CampaignsService, SedesService } from '../../core/services';

@Component({
  selector: 'app-sede-panel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="flex h-screen bg-cream overflow-hidden">
      <!-- Sidebar -->
      <aside class="w-60 shrink-0 bg-charcoal flex flex-col">
        <div class="px-5 py-5 border-b border-white/10">
          <div class="flex items-center gap-2.5 mb-3">
            <div
              class="w-8 h-8 rounded-lg bg-gradient-to-br from-terracotta to-coral flex items-center justify-center text-white text-xs font-800"
            >
              A'
            </div>
            <div>
              <p class="font-800 text-white text-sm">Alak'</p>
              <p class="text-[9px] text-white/40 font-500">Panel de Sede</p>
            </div>
          </div>

          @if (verifiedSedes().length > 0) {
            <div class="space-y-1.5">
              <label class="block text-[9px] uppercase tracking-wider text-white/40 font-700">
                Sede Aprobada Activa
              </label>
              <select
                [ngModel]="selectedSedeId()"
                (ngModelChange)="onSelectSede($event)"
                class="w-full px-2.5 py-2 rounded-xl bg-white/10 border border-white/15 text-white text-xs font-600 focus:outline-none focus:border-terracotta"
              >
                @for (s of verifiedSedes(); track s.id) {
                  <option [ngValue]="s.id" class="bg-charcoal text-white">
                    {{ s.entidad }}
                  </option>
                }
              </select>
              <div
                class="flex items-center gap-1.5 bg-sage-tint/15 border border-sage-mid/40 rounded-xl px-2.5 py-1"
              >
                <span class="text-[10px] font-600 text-sage-light">Sede Verificada / Activa</span>
              </div>
            </div>
          } @else {
            <div
              class="bg-danger-soft/20 border border-danger-border/40 rounded-xl px-2.5 py-2 text-[10px] text-white/80"
            >
              No hay sedes aprobadas aún en MySQL.
            </div>
          }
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
            <span class="text-[10px]">#</span>
          </button>
        </nav>

        @if (activeSede(); as sede) {
          <div class="px-4 py-4 border-t border-white/10">
            <p class="text-white text-xs font-600 truncate">{{ sede.entidad }}</p>
            <p class="text-white/40 text-[9px] truncate">{{ sede.email }}</p>
          </div>
        }
      </aside>

      <!-- Main -->
      <div class="flex-1 flex flex-col min-w-0">
        <header
          class="bg-cream-light border-b border-border px-6 py-3.5 flex items-center justify-between shrink-0"
        >
          <div>
            <h1 class="font-800 text-charcoal text-lg">Gestión de Campañas y Citas</h1>
            <p class="text-xs text-muted">
              Publica jornadas de salud animal y valida folios de asistencia
            </p>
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
                <div
                  class="p-3 rounded-xl bg-danger-soft text-danger text-xs font-600 border border-danger-border"
                >
                  {{ saveError() }}
                </div>
              }

              @if (saveSuccess()) {
                <div
                  class="p-3 rounded-xl bg-sage-soft text-sage text-xs font-600 border border-sage-border"
                >
                  {{ saveSuccess() }}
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

              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-600 text-charcoal-light mb-1">Modalidad de costo</label>
                  <select
                    [(ngModel)]="formCosto"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-border bg-cream text-sm"
                  >
                    <option value="gratuito">Gratuito</option>
                    <option value="cuota">Cuota de recuperación</option>
                  </select>
                </div>
                @if (formCosto === 'cuota') {
                  <div>
                    <label class="block text-xs font-600 text-charcoal-light mb-1">
                      Monto cuota (MXN)
                    </label>
                    <input
                      [(ngModel)]="formCuota"
                      placeholder="Ej. 150"
                      class="w-full px-3.5 py-2.5 rounded-xl border border-border bg-cream text-sm"
                    />
                  </div>
                }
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
                  [disabled]="
                    !selectedSedeId() ||
                    !formTitle ||
                    !formTipo ||
                    !formMunicipio ||
                    !formFecha ||
                    saving()
                  "
                  (click)="saveCampaign()"
                  class="w-full py-2.5 rounded-xl bg-terracotta text-white text-sm font-700 disabled:opacity-40 cursor-pointer"
                >
                  {{ saving() ? 'Publicando en MySQL...' : 'Publicar campaña' }}
                </button>
              </div>
            </div>
          } @else if (activeTab() === 'activas') {
            <div class="space-y-4">
              @if (campaigns().length === 0) {
                <div class="bg-cream-light rounded-2xl border border-border p-10 text-center">
                  <p class="text-sm font-700 text-charcoal mb-1">
                    Esta sede aún no tiene campañas publicadas
                  </p>
                  <p class="text-xs text-muted mb-4">
                    Crea la primera jornada desde la pestaña "+ Nueva campaña".
                  </p>
                  <button
                    type="button"
                    (click)="activeTab.set('nueva')"
                    class="px-4 py-2 rounded-xl bg-terracotta text-white text-xs font-700 cursor-pointer"
                  >
                    + Crear campaña ahora
                  </button>
                </div>
              }

              @for (c of campaigns(); track c.id) {
                <div class="bg-cream-light rounded-2xl border border-border p-5 space-y-3">
                  <div class="flex items-start justify-between gap-4 flex-wrap">
                    <div>
                      <div class="flex items-center gap-2 mb-1">
                        <span
                          class="px-2.5 py-0.5 rounded-full text-[10px] font-700 border border-border uppercase"
                        >
                          {{ c.status }}
                        </span>
                        <span
                          class="text-[10px] font-600 text-sage-mid bg-sage-tint px-2 py-0.5 rounded-full"
                        >
                          {{ c.municipio }}
                        </span>
                        <span class="text-[10px] font-600 text-muted">
                          {{ c.tipo }}
                        </span>
                      </div>
                      <h3 class="font-700 text-charcoal text-base">{{ c.title }}</h3>
                      <p class="text-xs text-muted">{{ c.direccion }}</p>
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
                      {{ c.cupoLleno ? 'Cupo lleno (clic para abrir)' : 'Cupo disponible' }}
                    </button>
                  </div>

                  <div class="flex items-center justify-between text-xs text-charcoal-light pt-2 border-t border-cream-divider">
                    <span>Fecha: {{ c.fecha }} | Horario: {{ c.horaInicio }} - {{ c.horaFin }}</span>
                    <span class="font-700">
                      Inscritos: {{ c.inscritos }} / {{ c.total }}
                    </span>
                  </div>
                </div>
              }
            </div>
          } @else {
            <!-- Validar Folio -->
            <div class="max-w-lg bg-cream-light rounded-2xl border border-border p-6 space-y-4">
              <h2 class="font-800 text-charcoal text-base">Validar Folio de Cita</h2>
              <div class="flex gap-2">
                <input
                  [(ngModel)]="folioInput"
                  placeholder="Ej. ALK-2026-0001"
                  class="flex-1 px-3.5 py-2.5 rounded-xl border border-border bg-cream text-sm uppercase"
                />
                <button
                  type="button"
                  (click)="buscarFolio()"
                  class="px-4 py-2.5 rounded-xl bg-charcoal text-white text-xs font-700 cursor-pointer"
                >
                  Buscar
                </button>
              </div>

              @if (folioError()) {
                <p class="text-xs text-danger font-600">{{ folioError() }}</p>
              }

              @if (folioData(); as f) {
                <div class="p-4 rounded-xl bg-cream border border-border space-y-2 text-xs">
                  <p><strong>Folio:</strong> {{ f.folio }}</p>
                  <p><strong>Campaña:</strong> {{ f.campana }}</p>
                  <p><strong>Mascota:</strong> {{ f.mascota }} ({{ f.especie }})</p>
                  <p><strong>Estado actual:</strong> {{ f.estado }}</p>
                  <div class="flex gap-2 pt-2">
                    <button
                      type="button"
                      (click)="marcarFolio('ATENDIDA')"
                      class="flex-1 py-2 rounded-xl bg-sage text-white font-700 cursor-pointer"
                    >
                      Marcar Atendida
                    </button>
                    <button
                      type="button"
                      (click)="marcarFolio('NO_ASISTIO')"
                      class="flex-1 py-2 rounded-xl border border-danger text-danger font-700 cursor-pointer"
                    >
                      No Asistió
                    </button>
                  </div>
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
  private readonly sedesService = inject(SedesService);

  readonly activeTab = signal<'nueva' | 'activas' | 'folios'>('activas');
  readonly verifiedSedes = signal<Sede[]>([]);
  readonly selectedSedeId = signal<number | null>(null);
  readonly activeSede = signal<Sede | null>(null);

  readonly campaigns = signal<SedeCampaign[]>([]);
  readonly metrics = signal<SedeCampaignMetrics>({
    activas: 0,
    borradores: 0,
    finalizadas: 0,
    total: 0,
    totalInscritos: 0,
    capacidadTotal: 0,
    ocupacionPorcentaje: 0,
  });

  readonly saving = signal(false);
  readonly saveError = signal<string | null>(null);
  readonly saveSuccess = signal<string | null>(null);

  readonly municipios = MUNICIPIOS_ZMG;
  readonly tiposServicio = TIPOS_SERVICIO_SEDE;
  readonly requisitosOpciones = REQUISITOS_OPCIONES_SEDE;

  formTitle = '';
  formTipo = '';
  formMunicipio = 'Guadalajara';
  formDireccion = '';
  formCupo = 30;
  formFecha = '';
  formHoraInicio = '08:30';
  formHoraFin = '14:00';
  formCosto: 'gratuito' | 'cuota' = 'gratuito';
  formCuota = '150';
  formRequisitos: string[] = ['Ayuno de 8 a 12 horas', 'Mascota sana y limpia'];

  folioInput = '';
  readonly folioData = signal<any | null>(null);
  readonly folioError = signal<string | null>(null);

  ngOnInit(): void {
    this.campaignsService.sedeCampaigns$.subscribe((list) => this.campaigns.set(list));
    this.campaignsService.sedeMetrics$.subscribe((m) => this.metrics.set(m));

    this.sedesService.verifiedSedes$.subscribe((sedes) => {
      this.verifiedSedes.set(sedes);
      if (sedes.length > 0 && !this.selectedSedeId()) {
        this.onSelectSede(sedes[0].id);
      }
    });
  }

  onSelectSede(id: number): void {
    this.selectedSedeId.set(id);
    const found = this.verifiedSedes().find((s) => s.id === id) ?? null;
    this.activeSede.set(found);
    if (found) {
      this.formMunicipio = found.municipio || 'Guadalajara';
    }
    this.campaignsService.loadFromBackend(id);
  }

  toggleReq(req: string): void {
    if (this.formRequisitos.includes(req)) {
      this.formRequisitos = this.formRequisitos.filter((r) => r !== req);
    } else {
      this.formRequisitos = [...this.formRequisitos, req];
    }
  }

  saveCampaign(): void {
    const idSede = this.selectedSedeId();
    if (!idSede || !this.formTitle.trim() || !this.formTipo || !this.formFecha) {
      return;
    }

    this.saving.set(true);
    this.saveError.set(null);
    this.saveSuccess.set(null);

    this.campaignsService
      .createSedeCampaign({
        idSede,
        title: this.formTitle.trim(),
        tipo: this.formTipo,
        municipio: this.formMunicipio || 'Guadalajara',
        direccion: this.formDireccion.trim() || this.activeSede()?.entidad || 'Sede ZMG',
        fecha: this.formFecha,
        horaInicio: this.formHoraInicio,
        horaFin: this.formHoraFin,
        costo: this.formCosto,
        cuota: this.formCuota,
        total: Number(this.formCupo) || 30,
        requisitos: this.formRequisitos,
      })
      .subscribe({
        next: (created) => {
          this.saving.set(false);
          this.saveSuccess.set(`Campaña "${created.title}" publicada correctamente en MySQL.`);
          this.formTitle = '';
          this.formDireccion = '';
          this.activeTab.set('activas');
        },
        error: (err) => {
          this.saving.set(false);
          this.saveError.set(err.error?.message || 'Error al publicar la campaña en MySQL.');
        },
      });
  }

  toggleCupo(id: number): void {
    this.campaignsService
      .toggleSedeCampaignCupo(id, this.selectedSedeId() ?? undefined)
      .subscribe();
  }

  buscarFolio(): void {
    if (!this.folioInput.trim()) return;
    this.folioError.set(null);
    this.folioData.set(null);
    this.campaignsService.getFolioDetalle(this.folioInput).subscribe({
      next: (data) => this.folioData.set(data),
      error: () => this.folioError.set('No se encontró ningún registro con ese folio.'),
    });
  }

  marcarFolio(estado: 'ATENDIDA' | 'NO_ASISTIO'): void {
    if (!this.folioInput.trim()) return;
    this.campaignsService.updateCitaEstado(this.folioInput, estado).subscribe({
      next: () => this.buscarFolio(),
    });
  }
}