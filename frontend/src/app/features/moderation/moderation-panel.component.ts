import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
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
          <div class="px-3 py-2.5 rounded-xl bg-terracotta text-white text-xs font-600 flex justify-between">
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
                Revisa, edita y gestiona la visibilidad de las campañas publicadas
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
              placeholder="Buscar campaña o sede..."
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
                      <p class="text-[10px] text-muted">{{ c.sede }}</p>
                    </td>
                    <td class="px-4 py-3.5 text-xs text-charcoal-light">{{ c.municipio }}</td>
                    <td class="px-4 py-3.5 text-xs font-600">
                      {{ c.visiblePublico ? 'Visible' : 'Oculto' }}
                    </td>
                    <td class="px-4 py-3.5 text-xs">
                      {{ c.reportes.length > 0 ? '⚠️ ' + c.reportes.length : '—' }}
                    </td>
                    <td class="px-4 py-3.5">
                      <span class="px-2.5 py-0.5 rounded-full text-[10px] font-700 border border-border">
                        {{ c.status }}
                      </span>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          @if (selected(); as campaign) {
            <aside
              class="w-80 shrink-0 border-l border-border bg-cream-light flex flex-col p-5 space-y-4 overflow-y-auto"
            >
              <div class="flex items-start justify-between gap-2 border-b border-border pb-3">
                <div>
                  <h2 class="font-800 text-charcoal text-sm">{{ campaign.titulo }}</h2>
                  <p class="text-[10px] text-muted">{{ campaign.sede }}</p>
                </div>
                <button
                  type="button"
                  (click)="selected.set(null)"
                  class="w-7 h-7 rounded-full bg-cream-surface text-xs cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <button
                type="button"
                (click)="toggleVisibility(campaign)"
                class="w-full py-2 px-3 rounded-xl border-2 text-xs font-700 cursor-pointer"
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

              <p class="text-xs text-charcoal-light leading-relaxed">{{ campaign.descripcion }}</p>

              @if (campaign.reportes.length > 0) {
                <div class="space-y-2">
                  <p class="text-[10px] font-700 text-muted uppercase tracking-widest">
                    Quejas ciudadanas ({{ campaign.reportes.length }})
                  </p>
                  @for (rep of campaign.reportes; track rep.id) {
                    <div class="bg-terracotta-tint rounded-xl p-3 border border-terracotta-border">
                      <p class="text-[10px] font-700 text-terracotta-text">{{ rep.tipo }}</p>
                      <p class="text-[11px] text-charcoal-light mt-1">{{ rep.descripcion }}</p>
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
                    (click)="restore(campaign.id)"
                    class="w-full py-2.5 rounded-xl bg-sage text-white text-xs font-700 cursor-pointer"
                  >
                    Reactivar campaña
                  </button>
                } @else {
                  <button
                    type="button"
                    [disabled]="!motivo.trim()"
                    (click)="suspend(campaign.id)"
                    class="w-full py-2.5 rounded-xl bg-amber-alert text-white text-xs font-700 disabled:opacity-40 cursor-pointer"
                  >
                    Suspender publicación
                  </button>
                }
                <button
                  type="button"
                  [disabled]="!motivo.trim()"
                  (click)="archive(campaign.id)"
                  class="w-full py-2.5 rounded-xl border-2 border-danger text-danger text-xs font-700 disabled:opacity-40 cursor-pointer"
                >
                  Archivar campaña
                </button>
              </div>
            </aside>
          }
        </div>
      </div>
    </div>
  `,
})
export class ModerationPanelComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly moderationService = inject(ModerationService);

  readonly currentUser = this.authService.currentUser;

  readonly campaigns = signal<AuditCampaign[]>([]);
  readonly selected = signal<AuditCampaign | null>(null);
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

  ngOnInit(): void {
    this.moderationService.moderationMetrics$.subscribe((m) => this.metrics.set(m));
    this.loadCampaigns();
  }

  loadCampaigns(): void {
    this.moderationService
      .getAuditCampaigns({
        search: this.search,
        status: this.filterStatus,
      })
      .subscribe((list) => this.campaigns.set(list));
  }

  selectCampaign(campaign: AuditCampaign): void {
    this.selected.set(campaign);
    this.motivo = '';
  }

  toggleVisibility(campaign: AuditCampaign): void {
    this.moderationService
      .toggleVisibility(campaign.id, !campaign.visiblePublico)
      .subscribe((updated) => {
        this.selected.set(updated);
        this.loadCampaigns();
      });
  }

  suspend(id: number): void {
    if (!this.motivo.trim()) {
      return;
    }
    this.moderationService.suspendCampaign(id, this.motivo).subscribe((updated) => {
      this.selected.set(updated);
      this.loadCampaigns();
    });
  }

  archive(id: number): void {
    if (!this.motivo.trim()) {
      return;
    }
    this.moderationService.archiveCampaign(id, this.motivo).subscribe((updated) => {
      this.selected.set(updated);
      this.loadCampaigns();
    });
  }

  restore(id: number): void {
    this.moderationService.restoreCampaign(id).subscribe((updated) => {
      this.selected.set(updated);
      this.loadCampaigns();
    });
  }

  logout(): void {
    this.authService.logout();
  }
}
