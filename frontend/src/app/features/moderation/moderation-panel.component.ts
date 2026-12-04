import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import {
  AuditCampaign,
  ModerationCampaignStatus,
  ModerationMetrics,
} from '../../core/models';
import { AuthService, ModerationService } from '../../core/services';

@Component({
  selector: 'app-moderation-panel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="flex h-screen bg-cream overflow-hidden">
      <!-- Sidebar -->
      <aside class="w-56 shrink-0 bg-charcoal flex flex-col">
        <div class="px-5 py-5 border-b border-white/10">
          <div class="flex items-center gap-2.5">
            <div
              class="w-8 h-8 rounded-lg bg-gradient-to-br from-terracotta to-coral flex items-center justify-center text-white text-xs"
            >
              🐾
            </div>
            <div>
              <p class="font-800 text-white text-sm">Alak'</p>
              <p class="text-[9px] text-white/40 font-500">Panel de Administración</p>
            </div>
          </div>
        </div>

        <nav class="flex-1 px-3 py-4">
          <div
            class="px-3 py-2.5 rounded-xl bg-terracotta text-white text-xs font-600 flex justify-between"
          >
            <span>Moderación</span>
            <span class="bg-white/20 px-1.5 py-0.5 rounded-full text-[10px]">
              {{ metrics().reportada }}
            </span>
          </div>
        </nav>

        <div class="px-4 py-4 border-t border-white/10 space-y-2.5">
          <div>
            <p class="text-white text-xs font-600 truncate">
              {{ currentUser()?.nombre || 'Admin General' }}
            </p>
            <p class="text-white/40 text-[9px] truncate">
              {{ currentUser()?.correo || 'admin&#64;alak.mx' }}
            </p>
          </div>
          <button
            type="button"
            (click)="logout()"
            class="w-full py-1.5 rounded-lg border border-white/15 text-[11px] font-600 text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            Cerrar sesión
          </button>
        </div>
      </aside>

      <!-- Main -->
      <div class="flex-1 flex flex-col min-w-0">
        <header class="bg-cream-light border-b border-border px-6 py-3.5 shrink-0">
          <div class="flex items-center justify-between gap-4 mb-3">
            <div>
              <h1 class="font-800 text-charcoal text-lg">
                Moderación y Auditoría de Campañas
              </h1>
              <p class="text-xs text-muted">
                Revisa, edita y gestiona la visibilidad de las campañas publicadas en MySQL
              </p>
            </div>
            @if (metrics().reportada > 0) {
              <div
                class="flex items-center gap-2 bg-terracotta-soft border border-terracotta-border rounded-xl px-3.5 py-2"
              >
                <span class="text-sm">⚠️</span>
                <p class="text-xs font-700 text-terracotta-text">
                  {{ metrics().reportada }} campaña(s) en revisión
                </p>
              </div>
            }
          </div>

          <div class="flex items-center gap-2.5 flex-wrap">
            <input
              [(ngModel)]="search"
              (ngModelChange)="loadCampaigns()"
              placeholder="Buscar campaña, sede o municipio..."
              class="flex-1 min-w-48 px-3 py-2 rounded-xl border border-border bg-cream text-xs text-charcoal"
            />
            <select
              [(ngModel)]="filterStatus"
              (ngModelChange)="loadCampaigns()"
              class="px-3 py-2 rounded-xl border border-border bg-cream text-xs text-charcoal cursor-pointer"
            >
              <option value="todos">Todos ({{ metrics().todos }})</option>
              <option value="activa">Activas ({{ metrics().activa }})</option>
              <option value="reportada">En revisión ({{ metrics().reportada }})</option>
              <option value="suspendida">Suspendidas ({{ metrics().suspendida }})</option>
              <option value="archivada">Archivadas ({{ metrics().archivada }})</option>
            </select>
          </div>
        </header>

        <div class="flex flex-1 min-h-0">
          <div class="flex-1 overflow-auto">
            @if (loading()) {
              <p class="text-xs text-muted p-8 text-center">Cargando campañas de auditoría...</p>
            } @else {
              <table class="w-full">
                <thead class="sticky top-0 bg-cream z-10">
                  <tr class="border-b border-border">
                    <th class="px-4 py-3 text-left text-[10px] font-700 text-muted uppercase">
                      Campaña / Sede
                    </th>
                    <th class="px-4 py-3 text-left text-[10px] font-700 text-muted uppercase">
                      Municipio
                    </th>
                    <th class="px-4 py-3 text-left text-[10px] font-700 text-muted uppercase">
                      Visibilidad
                    </th>
                    <th class="px-4 py-3 text-left text-[10px] font-700 text-muted uppercase">
                      Reportes
                    </th>
                    <th class="px-4 py-3 text-left text-[10px] font-700 text-muted uppercase">
                      Estado
                    </th>
                  </tr>
                </thead>
                <tbody>
                  @for (c of campaigns(); track c.id) {
                    <tr
                      (click)="selectCampaign(c)"
                      class="border-b border-cream-divider cursor-pointer hover:bg-terracotta-tint"
                      [class.bg-terracotta-soft]="selected()?.id === c.id"
                    >
                      <td class="px-4 py-3.5">
                        <p class="text-sm font-700 text-charcoal">{{ c.titulo }}</p>
                        <p class="text-[10px] text-muted">
                          {{ c.sede }}
                          @if (c.sedeVerificada) {
                            <span class="text-sage font-700">✓</span>
                          }
                        </p>
                      </td>
                      <td class="px-4 py-3.5 text-xs text-charcoal-light">{{ c.municipio }}</td>
                      <td class="px-4 py-3.5 text-xs font-600">
                        <span [class.text-sage]="c.visiblePublico" [class.text-muted]="!c.visiblePublico">
                          {{ c.visiblePublico ? 'Visible' : 'Oculto' }}
                        </span>
                      </td>
                      <td class="px-4 py-3.5 text-xs">
                        {{ c.reportes.length > 0 ? '⚠️ ' + c.reportes.length : '—' }}
                      </td>
                      <td class="px-4 py-3.5">
                        <span
                          class="px-2.5 py-0.5 rounded-full text-[10px] font-700 border uppercase"
                          [ngClass]="{
                            'bg-sage-soft text-sage border-sage-border': c.status === 'activa',
                            'bg-terracotta-soft text-terracotta-text border-terracotta-border':
                              c.status === 'reportada',
                            'bg-danger-soft text-danger border-danger-border':
                              c.status === 'suspendida',
                            'bg-cream-surface text-muted border-border': c.status === 'archivada'
                          }"
                        >
                          {{ c.status }}
                        </span>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>

              @if (campaigns().length === 0) {
                <div class="py-14 text-center">
                  <p class="text-sm font-600 text-charcoal">No hay campañas en esta categoría</p>
                </div>
              }
            }
          </div>

          @if (selected(); as campaign) {
            <aside
              class="w-96 shrink-0 border-l border-border bg-cream-light flex flex-col p-5 space-y-4 overflow-y-auto"
            >
              <div class="flex items-start justify-between gap-2 border-b border-border pb-3">
                <div>
                  <h2 class="font-800 text-charcoal text-sm">{{ campaign.titulo }}</h2>
                  <p class="text-[10px] text-muted">
                    {{ campaign.sede }} · {{ campaign.municipio }}
                  </p>
                </div>
                <button
                  type="button"
                  (click)="selected.set(null)"
                  class="w-7 h-7 rounded-full bg-cream-surface text-xs cursor-pointer"
                >
                  ✕
                </button>
              </div>

              @if (actionError()) {
                <div
                  class="p-2.5 rounded-xl bg-danger-soft text-danger text-xs font-600 border border-danger-border"
                >
                  {{ actionError() }}
                </div>
              }

              <div class="text-[11px] text-charcoal-light space-y-1 bg-cream rounded-xl p-3 border border-border">
                <p><strong>Fecha:</strong> {{ campaign.fechaCampana }} · {{ campaign.horario }}</p>
                <p><strong>Ubicación:</strong> {{ campaign.ubicacion }}</p>
                <p><strong>Costo:</strong> {{ campaign.costo }}</p>
              </div>

              <button
                type="button"
                [disabled]="saving()"
                (click)="toggleVisibility(campaign)"
                class="w-full py-2 px-3 rounded-xl border-2 text-xs font-700 cursor-pointer disabled:opacity-50"
                [ngClass]="
                  campaign.visiblePublico
                    ? 'border-sage bg-sage-tint text-sage'
                    : 'border-border bg-cream text-muted'
                "
              >
                {{
                  campaign.visiblePublico
                    ? '🌐 Visible en catálogo público (clic para ocultar)'
                    : '🚫 Oculto del catálogo (clic para mostrar)'
                }}
              </button>

              <!-- Editar título/descripción -->
              @if (editMode()) {
                <div class="space-y-2 bg-cream p-3 rounded-xl border border-border">
                  <p class="text-[10px] font-700 text-muted uppercase tracking-widest">
                    Editar información pública
                  </p>
                  <input
                    [(ngModel)]="editTitulo"
                    placeholder="Título de la campaña"
                    class="w-full px-3 py-2 rounded-lg border border-border bg-cream-light text-xs font-600"
                  />
                  <textarea
                    [(ngModel)]="editDescripcion"
                    rows="3"
                    placeholder="Descripción..."
                    class="w-full px-3 py-2 rounded-lg border border-border bg-cream-light text-xs"
                  ></textarea>
                  <div class="flex gap-2">
                    <button
                      type="button"
                      (click)="editMode.set(false)"
                      class="flex-1 py-1.5 rounded-lg border border-border text-xs font-600 text-muted cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      [disabled]="saving() || !editTitulo.trim()"
                      (click)="saveEdit(campaign.id)"
                      class="flex-1 py-1.5 rounded-lg bg-sage text-white text-xs font-700 cursor-pointer disabled:opacity-50"
                    >
                      Guardar cambios
                    </button>
                  </div>
                </div>
              } @else {
                <div class="space-y-1.5">
                  <div class="flex items-center justify-between">
                    <span class="text-[10px] font-700 text-muted uppercase tracking-widest">
                      Descripción
                    </span>
                    <button
                      type="button"
                      (click)="startEdit(campaign)"
                      class="text-[11px] font-600 text-terracotta hover:underline cursor-pointer"
                    >
                      ✏️ Editar contenido
                    </button>
                  </div>
                  <p class="text-xs text-charcoal-light leading-relaxed">{{ campaign.descripcion }}</p>
                </div>
              }

              @if (campaign.reportes.length > 0) {
                <div class="space-y-2">
                  <p class="text-[10px] font-700 text-muted uppercase tracking-widest">
                    Quejas ciudadanas ({{ campaign.reportes.length }})
                  </p>
                  @for (rep of campaign.reportes; track rep.id) {
                    <div class="bg-terracotta-tint rounded-xl p-3 border border-terracotta-border">
                      <div class="flex items-center justify-between gap-2">
                        <p class="text-[10px] font-700 text-terracotta-text">{{ rep.tipo }}</p>
                        <span class="text-[9px] text-muted">{{ rep.fecha }}</span>
                      </div>
                      <p class="text-[11px] text-charcoal-light mt-1">{{ rep.descripcion }}</p>
                      <p class="text-[9px] text-muted mt-1">— {{ rep.autor }}</p>
                    </div>
                  }
                </div>
              }

              <textarea
                [(ngModel)]="motivo"
                rows="3"
                placeholder="Motivo del ajuste / justificación..."
                class="w-full px-3 py-2 rounded-xl border border-border bg-cream text-xs"
              ></textarea>

              <div class="space-y-2 pt-2 border-t border-border">
                @if (campaign.status === 'suspendida' || campaign.status === 'archivada') {
                  <button
                    type="button"
                    [disabled]="saving()"
                    (click)="restore(campaign.id)"
                    class="w-full py-2.5 rounded-xl bg-sage text-white text-xs font-700 cursor-pointer disabled:opacity-50"
                  >
                    Reactivar campaña
                  </button>
                } @else {
                  <button
                    type="button"
                    [disabled]="saving() || !motivo.trim()"
                    (click)="suspend(campaign.id)"
                    class="w-full py-2.5 rounded-xl bg-amber-alert text-white text-xs font-700 disabled:opacity-40 cursor-pointer"
                  >
                    Suspender publicación
                  </button>
                }
                @if (campaign.status !== 'archivada') {
                  <button
                    type="button"
                    [disabled]="saving() || !motivo.trim()"
                    (click)="archive(campaign.id)"
                    class="w-full py-2.5 rounded-xl border-2 border-danger text-danger text-xs font-700 disabled:opacity-40 cursor-pointer"
                  >
                    Archivar campaña
                  </button>
                }
              </div>

              @if (campaign.historial.length > 0) {
                <div class="space-y-2 pt-3 border-t border-border">
                  <p class="text-[10px] font-700 text-muted uppercase tracking-widest">
                    Historial de auditoría
                  </p>
                  <div class="space-y-1.5">
                    @for (h of campaign.historial; track $index) {
                      <div class="text-[11px] bg-cream rounded-lg p-2 border border-border">
                        <div class="flex justify-between text-[9px] text-muted mb-0.5">
                          <span>{{ h.admin }}</span>
                          <span>{{ h.fecha }}</span>
                        </div>
                        <p class="text-charcoal-light font-500">{{ h.accion }}</p>
                      </div>
                    }
                  </div>
                </div>
              }
            </aside>
          }
        </div>
      </div>
    </div>
  `,
})
export class ModerationPanelComponent implements OnInit, OnDestroy {
  private readonly authService = inject(AuthService);
  private readonly moderationService = inject(ModerationService);
  private sub?: Subscription;

  readonly currentUser = this.authService.currentUser;
  readonly campaigns = signal<AuditCampaign[]>([]);
  readonly selected = signal<AuditCampaign | null>(null);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly actionError = signal('');
  readonly editMode = signal(false);
  readonly metrics = signal<ModerationMetrics>({
    todos: 0,
    activa: 0,
    reportada: 0,
    suspendida: 0,
    archivada: 0,
    totalReportes: 0,
  });

  search = '';
  filterStatus: 'todos' | ModerationCampaignStatus = 'todos';
  motivo = '';
  editTitulo = '';
  editDescripcion = '';

  ngOnInit(): void {
    this.sub = this.moderationService.moderationMetrics$.subscribe((m) => this.metrics.set(m));
    this.moderationService.refreshAuditCampaigns().subscribe({
      error: () => {},
    });
    this.loadCampaigns();
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  loadCampaigns(): void {
    this.loading.set(true);
    this.moderationService
      .getAuditCampaigns({
        search: this.search,
        status: this.filterStatus,
      })
      .subscribe({
        next: (list) => {
          this.campaigns.set(list);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }

  selectCampaign(campaign: AuditCampaign): void {
    this.selected.set(campaign);
    this.motivo = '';
    this.actionError.set('');
    this.editMode.set(false);
  }

  startEdit(campaign: AuditCampaign): void {
    this.editTitulo = campaign.titulo;
    this.editDescripcion = campaign.descripcion;
    this.editMode.set(true);
    this.actionError.set('');
  }

  saveEdit(id: number): void {
    if (!this.editTitulo.trim()) return;
    this.saving.set(true);
    this.actionError.set('');

    this.moderationService
      .editCampaignContent(id, this.editTitulo.trim(), this.editDescripcion.trim())
      .subscribe({
        next: (updated) => {
          this.saving.set(false);
          this.editMode.set(false);
          this.selected.set(updated);
          this.loadCampaigns();
        },
        error: (err) => {
          this.saving.set(false);
          this.actionError.set(err?.error?.message || 'No se pudo actualizar la campaña.');
        },
      });
  }

  toggleVisibility(campaign: AuditCampaign): void {
    this.saving.set(true);
    this.actionError.set('');
    this.moderationService
      .toggleVisibility(campaign.id, !campaign.visiblePublico)
      .subscribe({
        next: (updated) => {
          this.saving.set(false);
          this.selected.set(updated);
          this.loadCampaigns();
        },
        error: (err) => {
          this.saving.set(false);
          this.actionError.set(err?.error?.message || 'No se pudo cambiar la visibilidad.');
        },
      });
  }

  suspend(id: number): void {
    if (!this.motivo.trim()) return;
    this.saving.set(true);
    this.actionError.set('');
    this.moderationService.suspendCampaign(id, this.motivo).subscribe({
      next: (updated) => {
        this.saving.set(false);
        this.motivo = '';
        this.selected.set(updated);
        this.loadCampaigns();
      },
      error: (err) => {
        this.saving.set(false);
        this.actionError.set(err?.error?.message || 'No se pudo suspender la campaña.');
      },
    });
  }

  archive(id: number): void {
    if (!this.motivo.trim()) return;
    this.saving.set(true);
    this.actionError.set('');
    this.moderationService.archiveCampaign(id, this.motivo).subscribe({
      next: (updated) => {
        this.saving.set(false);
        this.motivo = '';
        this.selected.set(updated);
        this.loadCampaigns();
      },
      error: (err) => {
        this.saving.set(false);
        this.actionError.set(err?.error?.message || 'No se pudo archivar la campaña.');
      },
    });
  }

  restore(id: number): void {
    this.saving.set(true);
    this.actionError.set('');
    this.moderationService.restoreCampaign(id).subscribe({
      next: (updated) => {
        this.saving.set(false);
        this.selected.set(updated);
        this.loadCampaigns();
      },
      error: (err) => {
        this.saving.set(false);
        this.actionError.set(err?.error?.message || 'No se pudo reactivar la campaña.');
      },
    });
  }

  logout(): void {
    this.authService.logout();
  }
}
