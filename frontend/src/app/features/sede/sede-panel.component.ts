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

        <nav class="flex-1 px-3 py-4">
          <div class="px-3 py-2.5 rounded-xl bg-terracotta text-white text-xs font-600 flex justify-between">
            <span>Mis Campañas</span>
            <span class="bg-white/20 px-1.5 py-0.5 rounded-full text-[10px]">
              {{ metrics().activas }}
            </span>
          </div>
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
            <h1 class="font-800 text-charcoal text-lg">Gestión de Campañas</h1>
            <p class="text-xs text-muted">Publica y administra tus jornadas de salud animal</p>
          </div>
          <div class="flex items-center gap-3 text-xs text-muted">
            <span>
              <strong class="text-sage font-700">{{ metrics().activas }}</strong> activa(s)
            </span>
            <span class="text-border">|</span>
            <span>
              <strong class="text-muted font-700">{{ metrics().borradores }}</strong> borrador(es)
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
        </div>

        <div class="flex-1 overflow-auto p-6">
          @if (activeTab() === 'nueva') {
            <div class="max-w-2xl space-y-4 bg-cream-light p-6 rounded-2xl border border-border">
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

              <div>
                <label class="block text-xs font-600 text-charcoal-light mb-1">
                  Ubicación física *
                </label>
                <input
                  [(ngModel)]="formDireccion"
                  placeholder="Nombre del lugar, calle, número, colonia"
                  class="w-full px-3.5 py-2.5 rounded-xl border border-border bg-cream text-sm"
                />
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
                  (click)="saveCampaign(true)"
                  class="flex-1 py-2.5 rounded-xl border-2 border-border text-muted text-sm font-600 cursor-pointer"
                >
                  Guardar borrador
                </button>
                <button
                  type="button"
                  [disabled]="!formTitle || !formTipo || !formMunicipio || !formFecha"
                  (click)="saveCampaign(false)"
                  class="flex-1 py-2.5 rounded-xl bg-terracotta text-white text-sm font-700 disabled:opacity-40 cursor-pointer"
                >
                  Publicar campaña →
                </button>
              </div>
            </div>
          } @else {
            <div class="space-y-4">
              @for (c of campaigns(); track c.id) {
                <div class="bg-cream-light rounded-2xl border border-border p-5 space-y-3">
                  <div class="flex items-start justify-between gap-4 flex-wrap">
                    <div>
                      <div class="flex items-center gap-2 mb-1">
                        <span class="px-2.5 py-0.5 rounded-full text-[10px] font-700 border border-border">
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
                      {{ c.cupoLleno ? '✕ Cupo lleno' : 'Cupo disponible' }}
                    </button>
                  </div>

                  <div class="flex items-center justify-between text-xs text-charcoal-light">
                    <span>🗓 {{ c.fecha }} · 🕐 {{ c.horaInicio }} – {{ c.horaFin }}</span>
                    <span class="font-600 text-sage">
                      {{ c.inscritos }}/{{ c.total }} inscritos
                    </span>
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

  readonly activeTab = signal<'nueva' | 'activas'>('nueva');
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
  formRequisitos: string[] = [];

  ngOnInit(): void {
    this.campaignsService.sedeMetrics$.subscribe((m) => this.metrics.set(m));
    this.loadCampaigns();
  }

  loadCampaigns(): void {
    this.campaignsService.getSedeCampaigns().subscribe((list) => this.campaigns.set(list));
  }

  toggleReq(req: string): void {
    this.formRequisitos = this.formRequisitos.includes(req)
      ? this.formRequisitos.filter((r) => r !== req)
      : [...this.formRequisitos, req];
  }

  saveCampaign(asDraft: boolean): void {
    this.campaignsService
      .createSedeCampaign({
        title: this.formTitle || 'Borrador sin título',
        tipo: this.formTipo,
        municipio: this.formMunicipio,
        direccion: this.formDireccion,
        fecha: this.formFecha,
        horaInicio: this.formHoraInicio,
        horaFin: this.formHoraFin,
        costo: 'gratuito',
        cuota: '',
        requisitos: this.formRequisitos,
        asDraft,
      })
      .subscribe(() => {
        this.formTitle = '';
        this.formDireccion = '';
        this.formRequisitos = [];
        this.activeTab.set('activas');
        this.loadCampaigns();
      });
  }

  toggleCupo(id: number): void {
    this.campaignsService.toggleSedeCampaignCupo(id).subscribe(() => this.loadCampaigns());
  }
}
