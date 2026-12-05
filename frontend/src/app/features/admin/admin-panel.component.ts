import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AdminSedeMetrics, DocumentoSedeItem, Sede, SedeStatus } from '../../core/models';
import { AuthService, SedesService } from '../../core/services';

@Component({
  selector: 'app-admin-panel',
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

        <nav class="flex-1 px-3 py-4 space-y-1">
          <div class="px-3 py-2.5 rounded-xl bg-terracotta text-white text-xs font-600 flex justify-between">
            <span>Sedes Pendientes</span>
            <span class="bg-white/20 px-1.5 py-0.5 rounded-full text-[10px]">
              {{ metrics().pendiente }}
            </span>
          </div>
        </nav>

        <div class="px-4 py-4 border-t border-white/10 space-y-2.5">
          <div class="flex items-center gap-2.5">
            <div
              class="w-7 h-7 rounded-full bg-terracotta flex items-center justify-center text-white text-[10px] font-700"
            >
              A
            </div>
            <div class="min-w-0">
              <p class="text-white text-xs font-600 truncate">
                {{ currentUser()?.nombre || 'Admin General' }}
              </p>
              <p class="text-white/40 text-[9px] truncate">
                {{ currentUser()?.correo || 'admin&#64;alak.mx' }}
              </p>
            </div>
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
        <header
          class="bg-cream-light border-b border-border px-6 py-3.5 flex items-center justify-between shrink-0"
        >
          <div>
            <h1 class="font-800 text-charcoal text-lg">Validación de Sedes</h1>
            <p class="text-xs text-muted">
              Revisa y aprueba las solicitudes de sedes entrantes
            </p>
          </div>
          <div
            class="flex items-center gap-1.5 bg-terracotta-soft border border-terracotta-border rounded-xl px-3 py-1.5"
          >
            <span class="w-1.5 h-1.5 rounded-full bg-terracotta animate-pulse"></span>
            <span class="text-xs font-600 text-terracotta-text">
              {{ metrics().pendiente }} pendiente(s)
            </span>
          </div>
        </header>

        <div class="flex flex-1 min-h-0">
          <div class="flex-1 overflow-auto p-6">
            <!-- Stats row -->
            <div class="grid grid-cols-3 gap-3 mb-6">
              <div class="bg-cream-light rounded-2xl border border-border p-4 flex items-center gap-3">
                <div
                  class="w-10 h-10 rounded-xl flex items-center justify-center bg-terracotta-soft border border-terracotta-border font-800 text-lg text-terracotta"
                >
                  {{ metrics().pendiente }}
                </div>
                <p class="text-xs font-500 text-charcoal-light">Pendientes de revisión</p>
              </div>
              <div class="bg-cream-light rounded-2xl border border-border p-4 flex items-center gap-3">
                <div
                  class="w-10 h-10 rounded-xl flex items-center justify-center bg-sage-tint border border-sage-border font-800 text-lg text-sage"
                >
                  {{ metrics().aprobada }}
                </div>
                <p class="text-xs font-500 text-charcoal-light">Sedes verificadas activas</p>
              </div>
              <div class="bg-cream-light rounded-2xl border border-border p-4 flex items-center gap-3">
                <div
                  class="w-10 h-10 rounded-xl flex items-center justify-center bg-danger-soft border border-danger-border font-800 text-lg text-danger-text"
                >
                  {{ metrics().rechazada }}
                </div>
                <p class="text-xs font-500 text-charcoal-light">Solicitudes rechazadas</p>
              </div>
            </div>

            <!-- Filter tabs -->
            <div class="flex gap-1.5 mb-4">
              @for (tab of statusTabs; track tab.id) {
                <button
                  type="button"
                  (click)="setFilter(tab.id)"
                  class="px-3.5 py-1.5 rounded-xl text-xs font-600 transition-all cursor-pointer"
                  [ngClass]="
                    filterStatus() === tab.id
                      ? 'bg-charcoal text-white'
                      : 'bg-cream-light border border-border text-charcoal-light hover:border-terracotta'
                  "
                >
                  {{ tab.label }}
                </button>
              }
            </div>

            <!-- Table -->
            <div class="bg-cream-light rounded-2xl border border-border overflow-hidden">
              <table class="w-full">
                <thead>
                  <tr class="border-b border-border bg-cream">
                    <th class="px-4 py-3 text-left text-[10px] font-700 text-muted uppercase">
                      Fecha ingreso
                    </th>
                    <th class="px-4 py-3 text-left text-[10px] font-700 text-muted uppercase">
                      Entidad / Tipo
                    </th>
                    <th class="px-4 py-3 text-left text-[10px] font-700 text-muted uppercase">
                      Contacto
                    </th>
                    <th class="px-4 py-3 text-left text-[10px] font-700 text-muted uppercase">
                      Municipio
                    </th>
                    <th class="px-4 py-3 text-left text-[10px] font-700 text-muted uppercase">
                      Estado
                    </th>
                    <th class="px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody>
                  @for (s of sedes(); track s.id) {
                    <tr
                      (click)="selectSede(s)"
                      class="border-b border-cream-divider cursor-pointer transition-colors hover:bg-terracotta-tint"
                      [class.bg-terracotta-tint]="selected()?.id === s.id"
                    >
                      <td class="px-4 py-3.5 text-xs text-muted">{{ s.fechaIngreso }}</td>
                      <td class="px-4 py-3.5">
                        <p class="text-sm font-700 text-charcoal">{{ s.entidad }}</p>
                        <p class="text-[10px] text-muted">{{ s.tipo }}</p>
                      </td>
                      <td class="px-4 py-3.5">
                        <p class="text-xs font-600 text-charcoal">{{ s.contacto }}</p>
                        <p class="text-[10px] text-muted">{{ s.email }}</p>
                      </td>
                      <td class="px-4 py-3.5 text-xs text-charcoal-light">{{ s.municipio }}</td>
                      <td class="px-4 py-3.5">
                        <span
                          class="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-700 border"
                          [ngClass]="{
                            'bg-terracotta-soft text-terracotta-text border-terracotta-border':
                              s.status === 'pendiente',
                            'bg-sage-soft text-sage border-sage-border': s.status === 'aprobada',
                            'bg-danger-soft text-danger-text border-danger-border':
                              s.status === 'rechazada'
                          }"
                        >
                          {{
                            s.status === 'pendiente'
                              ? 'Pendiente'
                              : s.status === 'aprobada'
                                ? '✓ Verificada / Activa'
                                : '✕ Rechazada'
                          }}
                        </span>
                      </td>
                      <td class="px-4 py-3.5">
                        <button
                          type="button"
                          (click)="selectSede(s); $event.stopPropagation()"
                          class="text-xs font-600 text-terracotta hover:underline cursor-pointer"
                        >
                          Revisar →
                        </button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>

              @if (sedes().length === 0) {
                <div class="py-14 text-center">
                  <p class="text-sm font-600 text-charcoal">Sin solicitudes en esta categoría</p>
                </div>
              }
            </div>
          </div>

          <!-- Side detail panel -->
          @if (selected(); as sede) {
            <aside
              class="w-80 shrink-0 border-l border-border bg-cream-light flex flex-col h-full overflow-hidden p-5 space-y-4"
            >
              <div class="flex items-start justify-between gap-2 border-b border-border pb-3">
                <div>
                  <h2 class="font-800 text-charcoal text-base">{{ sede.entidad }}</h2>
                  <p class="text-xs text-muted">{{ sede.tipo }} · {{ sede.municipio }}</p>
                </div>
                <button
                  type="button"
                  (click)="selected.set(null)"
                  class="w-7 h-7 rounded-full bg-cream-surface text-xs cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div class="space-y-2 text-xs flex-1 overflow-y-auto">
                <p><span class="text-muted">Responsable:</span> {{ sede.responsable }}</p>
                <p><span class="text-muted">Teléfono:</span> {{ sede.telefono }}</p>
                <p><span class="text-muted">Correo:</span> {{ sede.email }}</p>
                <p><span class="text-muted">Dirección:</span> {{ sede.direccion }}</p>
                <p><span class="text-muted">Cédula:</span> {{ sede.cedula }}</p>

                <div class="pt-3 border-t border-border space-y-2">
                  <p class="font-700 text-charcoal">Documentos adjuntos</p>
                  @if (!sede.documentos || sede.documentos.length === 0) {
                    <p class="text-muted text-[11px]">Sin archivos cargados en Storage.</p>
                  } @else {
                    <div class="space-y-1.5">
                      @for (doc of sede.documentos; track doc.idDocumento) {
                        <div
                          class="flex items-center justify-between gap-2 p-2 rounded-lg bg-cream border border-border"
                        >
                          <div class="min-w-0">
                            <p class="font-600 text-charcoal truncate">{{ doc.nombreArchivo }}</p>
                            <p class="text-[10px] text-muted">
                              {{ doc.tipo }} · {{ doc.formato }} ·
                              {{ (doc.tamanoBytes / 1024).toFixed(1) }} KB
                            </p>
                          </div>
                          <button
                            type="button"
                            (click)="openDocument(sede.id, doc)"
                            class="px-2.5 py-1 rounded-md bg-sage-soft text-sage font-600 text-[11px] hover:bg-sage hover:text-white transition-colors cursor-pointer shrink-0"
                          >
                            Ver
                          </button>
                        </div>
                      }
                    </div>
                  }
                </div>

                @if (showRejectForm()) {
                  <div class="bg-danger-soft rounded-xl border border-danger-border p-3 space-y-2 mt-3">
                    <textarea
                      [(ngModel)]="motivoRechazo"
                      rows="3"
                      placeholder="Motivo del rechazo..."
                      class="w-full p-2 rounded-lg border border-danger-border bg-white text-xs"
                    ></textarea>
                    <div class="flex gap-2">
                      <button
                        type="button"
                        (click)="showRejectForm.set(false)"
                        class="flex-1 py-1.5 rounded-lg border border-danger-border text-danger-text text-xs font-600 cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        [disabled]="!motivoRechazo.trim()"
                        (click)="reject(sede.id)"
                        class="flex-1 py-1.5 rounded-lg bg-danger text-white text-xs font-700 disabled:opacity-40 cursor-pointer"
                      >
                        Confirmar rechazo
                      </button>
                    </div>
                  </div>
                }
              </div>

              @if (sede.status === 'pendiente' && !showRejectForm()) {
                <div class="pt-3 border-t border-border space-y-2">
                  <button
                    type="button"
                    (click)="approve(sede.id)"
                    class="w-full py-2.5 rounded-xl bg-sage text-white font-700 text-sm hover:bg-sage-dark cursor-pointer"
                  >
                    ✓ Aprobar Sede
                  </button>
                  <button
                    type="button"
                    (click)="showRejectForm.set(true)"
                    class="w-full py-2 rounded-xl border-2 border-danger text-danger font-600 text-sm hover:bg-danger hover:text-white cursor-pointer"
                  >
                    ✕ Rechazar Sede
                  </button>
                </div>
              }
            </aside>
          }
        </div>
      </div>
    </div>
  `,
})
export class AdminPanelComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly sedesService = inject(SedesService);

  readonly currentUser = this.authService.currentUser;

  readonly sedes = signal<Sede[]>([]);
  readonly selected = signal<Sede | null>(null);
  readonly filterStatus = signal<'todas' | SedeStatus>('todas');
  readonly showRejectForm = signal<boolean>(false);
  readonly metrics = signal<AdminSedeMetrics>({
    pendiente: 0,
    aprobada: 0,
    rechazada: 0,
    total: 0,
  });

  motivoRechazo = '';

  readonly statusTabs: { id: 'todas' | SedeStatus; label: string }[] = [
    { id: 'todas', label: 'Todas' },
    { id: 'pendiente', label: 'Pendientes' },
    { id: 'aprobada', label: 'Aprobadas' },
    { id: 'rechazada', label: 'Rechazadas' },
  ];

  ngOnInit(): void {
    this.sedesService.adminMetrics$.subscribe((m) => this.metrics.set(m));
    this.loadSedes();
  }

  loadSedes(): void {
    this.sedesService.getSedes({ status: this.filterStatus() }).subscribe((list) => {
      this.sedes.set(list);
    });
  }

  setFilter(status: 'todas' | SedeStatus): void {
    this.filterStatus.set(status);
    this.loadSedes();
  }

  selectSede(sede: Sede): void {
    this.selected.set(sede);
    this.showRejectForm.set(false);
    this.motivoRechazo = '';
  }

  approve(id: number): void {
    this.sedesService.approveSede(id).subscribe((updated) => {
      this.selected.set(updated);
      this.loadSedes();
    });
  }

  reject(id: number): void {
    if (!this.motivoRechazo.trim()) {
      return;
    }
    this.sedesService.rejectSede(id, this.motivoRechazo).subscribe((updated) => {
      this.selected.set(updated);
      this.showRejectForm.set(false);
      this.loadSedes();
    });
  }

  openDocument(idSede: number, doc: DocumentoSedeItem): void {
    this.sedesService.downloadDocumento(idSede, doc.idDocumento).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank', 'noopener');
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      },
      error: (err) => {
        console.error('No se pudo abrir el documento:', err);
      },
    });
  }

  logout(): void {
    this.authService.logout();
  }
}
