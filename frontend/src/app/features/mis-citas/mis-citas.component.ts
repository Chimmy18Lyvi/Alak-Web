import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MyAppointment } from '../../core/models';
import { AuthService, CampaignsService } from '../../core/services';

@Component({
  selector: 'app-mis-citas',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="min-h-screen bg-cream">
      <!-- Header -->
      <header class="sticky top-0 z-40 bg-cream-light/95 backdrop-blur-md border-b border-border">
        <div class="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div class="flex items-center gap-3">
            <a
              routerLink="/"
              class="px-3 py-1.5 rounded-xl border border-border bg-cream text-xs font-600 text-charcoal-light hover:border-terracotta hover:text-terracotta transition-colors"
            >
              ← Campañas
            </a>
            <div>
              <h1 class="font-800 text-charcoal text-base sm:text-lg leading-tight">Mis Citas</h1>
              <p class="text-[11px] text-muted hidden sm:block">
                {{ currentUser()?.nombre }} · {{ currentUser()?.correo }}
              </p>
            </div>
          </div>

          <button
            type="button"
            (click)="logout()"
            class="px-3.5 py-1.5 rounded-xl border border-border bg-cream-light text-xs font-600 text-charcoal-light hover:border-danger hover:text-danger transition-colors cursor-pointer"
          >
            Cerrar sesión
          </button>
        </div>
      </header>

      <main class="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <!-- Filter tabs -->
        <div class="flex items-center justify-between gap-3 flex-wrap">
          <div class="flex gap-1.5 flex-wrap">
            @for (tab of statusTabs; track tab.id) {
              <button
                type="button"
                (click)="filterEstado.set(tab.id)"
                class="px-3.5 py-1.5 rounded-xl text-xs font-600 transition-all cursor-pointer"
                [ngClass]="
                  filterEstado() === tab.id
                    ? 'bg-charcoal text-white'
                    : 'bg-cream-light border border-border text-charcoal-light hover:border-terracotta'
                "
              >
                {{ tab.label }}
              </button>
            }
          </div>
          <p class="text-xs text-muted">
            <strong class="text-charcoal font-700">{{ filteredCitas().length }}</strong> cita(s)
          </p>
        </div>

        @if (error()) {
          <div
            class="p-3 rounded-xl bg-danger-soft text-danger text-xs font-600 border border-danger-border"
          >
            {{ error() }}
          </div>
        }

        @if (loading()) {
          <div class="bg-cream-light rounded-2xl border border-border p-12 text-center">
            <p class="text-sm text-muted">Cargando tus citas...</p>
          </div>
        } @else if (filteredCitas().length === 0) {
          <div class="bg-cream-light rounded-2xl border border-border p-12 text-center space-y-3">
            <p class="text-3xl">🐾</p>
            <h2 class="font-800 text-charcoal text-base">
              {{ citas().length === 0 ? 'Aún no tienes citas registradas' : 'Sin citas en este estado' }}
            </h2>
            <p class="text-xs text-muted max-w-md mx-auto">
              Explora las jornadas de esterilización y vacunación disponibles en la ZMG y aparta un lugar para tu mascota.
            </p>
            <a
              routerLink="/"
              class="inline-block px-5 py-2.5 rounded-xl bg-terracotta text-white text-xs font-700 hover:bg-terracotta-dark transition-colors"
            >
              Ver campañas disponibles →
            </a>
          </div>
        } @else {
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            @for (cita of filteredCitas(); track cita.folio) {
              <article
                class="bg-cream-light rounded-2xl border border-border p-5 flex flex-col gap-3 shadow-sm"
              >
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <p class="text-[10px] font-700 text-muted uppercase tracking-widest">
                      Folio digital
                    </p>
                    <p class="font-mono font-800 text-terracotta text-base">{{ cita.folio }}</p>
                  </div>
                  <span
                    class="px-2.5 py-0.5 rounded-full text-[10px] font-700 border uppercase"
                    [ngClass]="{
                      'bg-sage-soft text-sage border-sage-border':
                        cita.estado === 'CONFIRMADA' || cita.estado === 'ATENDIDA',
                      'bg-danger-soft text-danger border-danger-border':
                        cita.estado === 'CANCELADA' || cita.estado === 'NO_ASISTIO'
                    }"
                  >
                    {{ cita.estado }}
                  </span>
                </div>

                <div>
                  <h2 class="font-800 text-charcoal text-base leading-snug">{{ cita.campana }}</h2>
                  <p class="text-xs text-muted mt-0.5">{{ cita.sede }}</p>
                </div>

                <div class="bg-cream rounded-xl border border-border p-3 text-xs text-charcoal-light space-y-1">
                  <p>
                    🗓️ <strong>Fecha:</strong> {{ cita.fechaCampana }}
                    @if (cita.horario) {
                      <span> · 🕐 <strong>Turno:</strong> {{ cita.horario }}</span>
                    } @else if (cita.horaCampana) {
                      <span> · 🕐 {{ cita.horaCampana }}</span>
                    }
                  </p>
                  <p>📍 <strong>Ubicación:</strong> {{ cita.direccion }}</p>
                  <p>
                    🐾 <strong>Mascota:</strong> {{ cita.mascota.nombre }} ({{ cita.mascota.especie }},
                    {{ cita.mascota.edadMeses }} meses, {{ cita.mascota.pesoKg }} kg)
                  </p>
                </div>

                @if (cita.estado === 'CONFIRMADA') {
                  <div class="pt-2 border-t border-border mt-auto flex items-center justify-between gap-2">
                    <span class="text-[11px] text-sage font-600">
                      {{ cita.aceptaCompromisoAyuno ? '✓ Ayuno confirmado' : '' }}
                    </span>
                    <button
                      type="button"
                      [disabled]="cancelingFolio() === cita.folio"
                      (click)="cancelarCita(cita.folio)"
                      class="px-3.5 py-1.5 rounded-xl border border-danger-border bg-danger-soft text-danger text-xs font-700 hover:bg-danger hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {{ cancelingFolio() === cita.folio ? 'Cancelando...' : 'Cancelar cita' }}
                    </button>
                  </div>
                }
              </article>
            }
          </div>
        }
      </main>
    </div>
  `,
})
export class MisCitasComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly campaignsService = inject(CampaignsService);

  readonly currentUser = this.authService.currentUser;
  readonly citas = signal<MyAppointment[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly cancelingFolio = signal<string | null>(null);
  readonly filterEstado = signal<'TODAS' | 'CONFIRMADA' | 'ATENDIDA' | 'CANCELADA'>('TODAS');

  readonly statusTabs: { id: 'TODAS' | 'CONFIRMADA' | 'ATENDIDA' | 'CANCELADA'; label: string }[] =
    [
      { id: 'TODAS', label: 'Todas' },
      { id: 'CONFIRMADA', label: 'Confirmadas' },
      { id: 'ATENDIDA', label: 'Atendidas' },
      { id: 'CANCELADA', label: 'Canceladas' },
    ];

  readonly filteredCitas = computed(() => {
    const estado = this.filterEstado();
    if (estado === 'TODAS') return this.citas();
    return this.citas().filter((c) => c.estado === estado);
  });

  ngOnInit(): void {
    this.loadCitas();
  }

  loadCitas(): void {
    this.loading.set(true);
    this.error.set('');
    this.campaignsService.getMisCitas().subscribe({
      next: (list) => {
        this.citas.set(list);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err?.error?.message || 'No se pudieron cargar tus citas.');
      },
    });
  }

  cancelarCita(folio: string): void {
    this.cancelingFolio.set(folio);
    this.error.set('');
    this.campaignsService.cancelarMiCita(folio).subscribe({
      next: (res) => {
        this.cancelingFolio.set(null);
        this.citas.update((list) =>
          list.map((c) => (c.folio === folio ? { ...c, estado: res.estado } : c)),
        );
      },
      error: (err) => {
        this.cancelingFolio.set(null);
        this.error.set(err?.error?.message || 'No se pudo cancelar la cita.');
      },
    });
  }

  logout(): void {
    this.authService.logout();
  }
}
