import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { REQUISITOS_OPCIONES_SEDE, TIPOS_SERVICIO_SEDE } from '../../core/constants';
import { Sede, SedeCampaign, SedeCampaignMetrics, SedeStatus } from '../../core/models';
import { AuthService, CampaignsService, SedesService } from '../../core/services';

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
              🐾
            </div>
            <div>
              <p class="font-800 text-white text-sm">Alak'</p>
              <p class="text-[9px] text-white/40 font-500">
                {{ showAdminDirectory() ? 'Directorio de Sedes' : 'Panel de Sede' }}
              </p>
            </div>
          </div>

          @if (!showAdminDirectory()) {
            <div
              class="flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 border"
              [ngClass]="
                activeSedeStatus() === 'aprobada'
                  ? 'bg-sage-tint/15 border-sage-mid/40'
                  : 'bg-terracotta-soft/15 border-terracotta-border/40'
              "
            >
              <span
                class="text-[10px] font-600"
                [ngClass]="
                  activeSedeStatus() === 'aprobada' ? 'text-sage-light' : 'text-terracotta-border'
                "
              >
                {{
                  activeSedeStatus() === 'aprobada'
                    ? '★ Sede Verificada / Activa'
                    : activeSedeStatus() === 'pendiente'
                      ? '⏳ Sede Pendiente'
                      : '✕ Sede Rechazada'
                }}
              </span>
            </div>
          } @else {
            <div
              class="flex items-center gap-1.5 bg-terracotta/20 border border-terracotta/40 rounded-xl px-2.5 py-1.5"
            >
              <span class="text-[10px] font-600 text-terracotta-border">
                🛡 Vista Administrador
              </span>
            </div>
          }
        </div>

        <nav class="flex-1 px-3 py-4 space-y-1.5">
          @if (showAdminDirectory()) {
            <div
              class="px-3 py-2.5 rounded-xl bg-terracotta text-white text-xs font-600 flex justify-between"
            >
              <span>Sedes existentes</span>
              <span class="bg-white/20 px-1.5 py-0.5 rounded-full text-[10px]">
                {{ allSedes().length }}
              </span>
            </div>
          } @else {
            @if (isAdmin()) {
              <button
                type="button"
                (click)="backToSedesList()"
                class="w-full px-3 py-2 rounded-xl text-xs font-600 text-white/80 hover:bg-white/10 flex items-center gap-1.5 cursor-pointer transition-colors mb-2 border border-white/10"
              >
                <span>←</span>
                <span>Todas las sedes</span>
              </button>
            }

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
          }
        </nav>

        <div class="px-4 py-4 border-t border-white/10 space-y-2.5">
          <div>
            <p class="text-white text-xs font-600 truncate">
              {{ showAdminDirectory() ? currentUser()?.nombre || 'Admin General' : activeSedeName() }}
            </p>
            <p class="text-white/40 text-[9px] truncate">
              {{
                showAdminDirectory()
                  ? currentUser()?.correo || 'admin&#64;alak.mx'
                  : activeSedeEmail()
              }}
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
      @if (showAdminDirectory()) {
        <div class="flex-1 flex flex-col min-w-0">
          <header
            class="bg-cream-light border-b border-border px-6 py-3.5 flex items-center justify-between gap-4 shrink-0 flex-wrap"
          >
            <div>
              <h1 class="font-800 text-charcoal text-lg">Listado de Sedes Registradas</h1>
              <p class="text-xs text-muted">
                Selecciona una sede existente para abrir y administrar sus campañas y folios
              </p>
            </div>

            <div class="flex items-center gap-2 flex-wrap">
              <input
                [ngModel]="sedeSearch()"
                (ngModelChange)="sedeSearch.set($event)"
                placeholder="Buscar sede o municipio..."
                class="px-3.5 py-2 rounded-xl border border-border bg-cream text-xs text-charcoal min-w-52"
              />
              <select
                [ngModel]="sedeStatusFilter()"
                (ngModelChange)="sedeStatusFilter.set($event)"
                class="px-3 py-2 rounded-xl border border-border bg-cream text-xs text-charcoal cursor-pointer"
              >
                <option value="todas">Todas ({{ allSedes().length }})</option>
                <option value="aprobada">Aprobadas</option>
                <option value="pendiente">Pendientes</option>
                <option value="rechazada">Rechazadas</option>
              </select>
            </div>
          </header>

          <div class="flex-1 overflow-auto p-6">
            @if (filteredSedes().length === 0) {
              <div class="bg-cream-light rounded-2xl border border-border p-12 text-center">
                <p class="font-700 text-charcoal text-sm mb-1">
                  No se encontraron sedes con esos filtros
                </p>
                <p class="text-xs text-muted">
                  Prueba limpiando el buscador o cambiando el estado.
                </p>
              </div>
            } @else {
              <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                @for (sede of filteredSedes(); track sede.id) {
                  <article
                    class="bg-cream-light rounded-2xl border border-border p-5 flex flex-col gap-3 hover:shadow-md transition-shadow"
                  >
                    <div class="flex items-start justify-between gap-2">
                      <div>
                        <span
                          class="text-[10px] font-600 text-sage-mid bg-sage-tint px-2 py-0.5 rounded-full"
                        >
                          {{ sede.municipio }}
                        </span>
                        <h2 class="font-800 text-charcoal text-base mt-1.5 leading-snug">
                          {{ sede.entidad }}
                        </h2>
                        <p class="text-[11px] text-muted">{{ sede.tipo }}</p>
                      </div>

                      <span
                        class="px-2.5 py-0.5 rounded-full text-[10px] font-700 border shrink-0"
                        [ngClass]="{
                          'bg-sage-soft text-sage border-sage-border': sede.status === 'aprobada',
                          'bg-terracotta-soft text-terracotta-text border-terracotta-border':
                            sede.status === 'pendiente',
                          'bg-danger-soft text-danger-text border-danger-border':
                            sede.status === 'rechazada'
                        }"
                      >
                        {{
                          sede.status === 'aprobada'
                            ? '✓ Activa'
                            : sede.status === 'pendiente'
                              ? 'Pendiente'
                              : 'Rechazada'
                        }}
                      </span>
                    </div>

                    <div class="text-xs text-charcoal-light space-y-1">
                      <p class="truncate">📍 {{ sede.direccion }}</p>
                      <p class="truncate">✉️ {{ sede.email }}</p>
                      <p>📞 {{ sede.telefono }}</p>
                    </div>

                    <div
                      class="pt-3 mt-auto border-t border-border flex items-center justify-between gap-3"
                    >
                      <span class="text-[11px] text-muted">
                        <strong class="text-charcoal font-700">
                          {{ campaignCountForSede(sede.id) }}
                        </strong>
                        campaña(s)
                      </span>
                      <button
                        type="button"
                        (click)="openSede(sede)"
                        class="px-4 py-2 rounded-xl bg-terracotta text-white text-xs font-700 hover:bg-terracotta-dark transition-colors cursor-pointer"
                      >
                        Abrir sede →
                      </button>
                    </div>
                  </article>
                }
              </div>
            }
          </div>
        </div>
      } @else {
        <div class="flex-1 flex flex-col min-w-0">
          <header
            class="bg-cream-light border-b border-border px-6 py-3.5 flex items-center justify-between shrink-0 gap-4 flex-wrap"
          >
            <div class="flex items-center gap-3">
              @if (isAdmin()) {
                <button
                  type="button"
                  (click)="backToSedesList()"
                  class="px-3 py-1.5 rounded-xl border border-border bg-cream text-xs font-600 text-charcoal-light hover:border-terracotta hover:text-terracotta transition-colors cursor-pointer"
                >
                  ← Sedes
                </button>
              }
              <div>
                <h1 class="font-800 text-charcoal text-lg">
                  {{ activeSedeName() }} — Campañas y Citas
                </h1>
                <p class="text-xs text-muted">
                  Publica jornadas de salud animal y valida folios de asistencia
                </p>
              </div>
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
                      @for (m of municipios(); track m) {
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
                    <label class="block text-xs font-600 text-charcoal-light mb-1">
                      Modalidad de costo
                    </label>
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
                      !activeSedeId() ||
                      !formTitle ||
                      !formTipo ||
                      !formMunicipio ||
                      !formFecha ||
                      saving()
                    "
                    (click)="saveCampaign()"
                    class="w-full py-2.5 rounded-xl bg-terracotta text-white text-sm font-700 disabled:opacity-40 cursor-pointer"
                  >
                    {{ saving() ? 'Publicando en MySQL...' : 'Publicar campaña →' }}
                  </button>
                </div>
              </div>
            } @else if (activeTab() === 'activas') {
              @if (campaigns().length === 0) {
                <div class="bg-cream-light rounded-2xl border border-border p-10 text-center space-y-3">
                  <p class="font-700 text-charcoal text-sm">
                    Esta sede aún no tiene campañas publicadas
                  </p>
                  <p class="text-xs text-muted">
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
              } @else {
                <div class="space-y-4">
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
                            <span class="text-[10px] font-600 text-muted">{{ c.tipo }}</span>
                          </div>
                          <h3 class="font-700 text-charcoal text-base">{{ c.title }}</h3>
                          <p class="text-xs text-muted">📍 {{ c.direccion }}</p>
                        </div>

                        <div class="flex items-center gap-2">
                          <button
                            type="button"
                            (click)="startEditSchedule(c)"
                            class="px-3 py-1.5 rounded-xl text-xs font-700 border border-border bg-cream text-charcoal-light hover:border-terracotta hover:text-terracotta cursor-pointer"
                          >
                            ✏️ Editar horario
                          </button>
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
                      </div>

                      @if (editingScheduleId() === c.id) {
                        <div class="bg-cream rounded-xl border border-border p-3 space-y-2.5">
                          @if (scheduleError()) {
                            <p class="text-xs text-danger font-600">{{ scheduleError() }}</p>
                          }
                          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <div>
                              <label class="block text-[10px] font-600 text-muted mb-1">Fecha</label>
                              <input
                                type="date"
                                [(ngModel)]="editFecha"
                                class="w-full px-3 py-1.5 rounded-lg border border-border bg-cream-light text-xs"
                              />
                            </div>
                            <div>
                              <label class="block text-[10px] font-600 text-muted mb-1">
                                Hora inicio
                              </label>
                              <input
                                type="time"
                                [(ngModel)]="editHoraInicio"
                                class="w-full px-3 py-1.5 rounded-lg border border-border bg-cream-light text-xs"
                              />
                            </div>
                            <div>
                              <label class="block text-[10px] font-600 text-muted mb-1">
                                Hora fin
                              </label>
                              <input
                                type="time"
                                [(ngModel)]="editHoraFin"
                                class="w-full px-3 py-1.5 rounded-lg border border-border bg-cream-light text-xs"
                              />
                            </div>
                          </div>
                          <div class="flex justify-end gap-2">
                            <button
                              type="button"
                              (click)="cancelEditSchedule()"
                              class="px-3 py-1.5 rounded-lg border border-border text-xs font-600 text-muted cursor-pointer"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              [disabled]="savingSchedule() || !editFecha || !editHoraInicio || !editHoraFin"
                              (click)="saveSchedule(c.id)"
                              class="px-4 py-1.5 rounded-lg bg-sage text-white text-xs font-700 cursor-pointer disabled:opacity-50"
                            >
                              {{ savingSchedule() ? 'Guardando...' : 'Guardar horario' }}
                            </button>
                          </div>
                        </div>
                      }

                      <div
                        class="flex items-center justify-between text-xs text-charcoal-light pt-2 border-t border-cream-divider"
                      >
                        <span>🗓 {{ c.fecha }} · 🕐 {{ c.horaInicio }} – {{ c.horaFin }}</span>
                        <span class="font-600 text-sage">
                          {{ c.inscritos }}/{{ c.total }} inscritos ({{ c.total - c.inscritos }} libres)
                        </span>
                      </div>
                    </div>
                  }
                </div>
              }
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
                  <div
                    class="p-3 rounded-xl bg-danger-soft text-danger text-xs font-600 border border-danger-border"
                  >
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
                          'bg-sage-tint text-sage':
                            cita.estado === 'CONFIRMADA' || cita.estado === 'ATENDIDA',
                          'bg-danger-soft text-danger':
                            cita.estado === 'CANCELADA' || cita.estado === 'NO_ASISTIO'
                        }"
                      >
                        {{ cita.estado }}
                      </span>
                    </div>

                    <div class="text-xs text-charcoal-light space-y-1">
                      <p>
                        <strong>Campaña:</strong> {{ cita.campana }} ({{ cita.fechaCampana }})
                        @if (cita.horario) {
                          <span> · 🕐 {{ cita.horario }}</span>
                        }
                      </p>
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
                      <div class="flex gap-2 pt-2 border-t border-border flex-wrap">
                        <button
                          type="button"
                          (click)="cambiarEstadoFolio('ATENDIDA')"
                          class="flex-1 py-2 px-3 rounded-xl bg-sage text-white text-xs font-700 cursor-pointer"
                        >
                          ✓ Marcar Atendida
                        </button>
                        <button
                          type="button"
                          (click)="cambiarEstadoFolio('NO_ASISTIO')"
                          class="flex-1 py-2 px-3 rounded-xl border border-border bg-cream-light text-charcoal text-xs font-700 cursor-pointer"
                        >
                          No Asistió
                        </button>
                        <button
                          type="button"
                          (click)="cambiarEstadoFolio('CANCELADA')"
                          class="flex-1 py-2 px-3 rounded-xl border border-danger-border bg-danger-soft text-danger text-xs font-700 cursor-pointer"
                        >
                          ✕ Cancelar y liberar
                        </button>
                      </div>
                    }
                  </div>
                }
              </div>
            }
          </div>
        </div>
      }
    </div>
  `,
})
export class SedePanelComponent implements OnInit, OnDestroy {
  private readonly authService = inject(AuthService);
  private readonly campaignsService = inject(CampaignsService);
  private readonly sedesService = inject(SedesService);

  private subs = new Subscription();

  readonly currentUser = this.authService.currentUser;
  readonly isAdmin = this.authService.isAdmin;

  readonly allSedes = signal<Sede[]>([]);
  readonly selectedSede = signal<Sede | null>(null);
  readonly sedeSearch = signal('');
  readonly sedeStatusFilter = signal<'todas' | SedeStatus>('todas');

  readonly activeTab = signal<'nueva' | 'activas' | 'folios'>('activas');
  readonly allCampaigns = signal<SedeCampaign[]>([]);
  readonly saving = signal(false);
  readonly saveError = signal<string | null>(null);
  readonly saveSuccess = signal<string | null>(null);

  readonly showAdminDirectory = computed(() => this.isAdmin() && this.selectedSede() === null);

  readonly activeSedeId = computed<number | undefined>(() => {
    if (this.isAdmin()) {
      return this.selectedSede()?.id;
    }
    return this.currentUser()?.idSede ?? undefined;
  });

  readonly activeSedeRecord = computed<Sede | null>(() => {
    const id = this.activeSedeId();
    if (!id) return null;
    return this.allSedes().find((s) => s.id === id) ?? this.selectedSede();
  });

  readonly activeSedeName = computed(
    () =>
      this.activeSedeRecord()?.entidad ||
      this.currentUser()?.sedeNombre ||
      this.currentUser()?.nombre ||
      'Sede Veterinaria',
  );

  readonly activeSedeEmail = computed(
    () => this.activeSedeRecord()?.email || this.currentUser()?.correo || 'sede@alak.mx',
  );

  readonly activeSedeStatus = computed<SedeStatus>(
    () => this.activeSedeRecord()?.status ?? 'aprobada',
  );

  readonly filteredSedes = computed(() => {
    const q = this.sedeSearch().trim().toLowerCase();
    const status = this.sedeStatusFilter();

    return this.allSedes().filter((s) => {
      const matchStatus = status === 'todas' || s.status === status;
      const matchQuery =
        !q ||
        s.entidad.toLowerCase().includes(q) ||
        s.municipio.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.tipo.toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  });

  readonly campaigns = computed(() => {
    const list = this.allCampaigns();
    const sedeId = this.activeSedeId();
    if (!sedeId) return list;
    return list.filter((c) => !c.idSede || c.idSede === sedeId);
  });

  readonly metrics = computed<SedeCampaignMetrics>(() => {
    const list = this.campaigns();
    const activas = list.filter((c) => c.status === 'activa').length;
    const borradores = list.filter((c) => c.status === 'borrador').length;
    const finalizadas = list.filter((c) => c.status === 'finalizada').length;
    const totalInscritos = list.reduce((acc, c) => acc + c.inscritos, 0);
    const capacidadTotal = list.reduce((acc, c) => acc + c.total, 0);
    const ocupacionPorcentaje =
      capacidadTotal > 0 ? Math.round((totalInscritos / capacidadTotal) * 100) : 0;

    return {
      activas,
      borradores,
      finalizadas,
      total: list.length,
      totalInscritos,
      capacidadTotal,
      ocupacionPorcentaje,
    };
  });

  readonly tiposServicio = TIPOS_SERVICIO_SEDE;
  readonly municipios = signal<string[]>([]);
  readonly requisitosOpciones = REQUISITOS_OPCIONES_SEDE;

  formTitle = '';
  formTipo = '';
  formMunicipio = 'Guadalajara';
  formDireccion = '';
  formFecha = '';
  formHoraInicio = '08:30';
  formHoraFin = '14:00';
  formCupo = 30;
  formCosto: 'gratuito' | 'cuota' = 'gratuito';
  formCuota = '150';
  formRequisitos: string[] = ['Ayuno de 8 a 12 horas', 'Mascota sana y limpia'];

  // Buscador de folios
  folioQuery = '';
  readonly searchingFolio = signal(false);
  readonly folioError = signal('');
  readonly folioResult = signal<any | null>(null);

  // Edición de fecha/horario
  readonly editingScheduleId = signal<number | null>(null);
  readonly savingSchedule = signal(false);
  readonly scheduleError = signal('');
  editFecha = '';
  editHoraInicio = '';
  editHoraFin = '';

  ngOnInit(): void {
    this.subs.add(this.sedesService.sedes$.subscribe((sedes) => this.allSedes.set(sedes)));
    this.subs.add(
      this.campaignsService.sedeCampaigns$.subscribe((list) => this.allCampaigns.set(list)),
    );
    this.subs.add(
      this.campaignsService.municipios$.subscribe((list) =>
        this.municipios.set(list.filter((m) => m !== 'Todos los municipios')),
      ),
    );
    this.sedesService.loadFromBackend();
    this.campaignsService.loadFromBackend();
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  openSede(sede: Sede): void {
    this.selectedSede.set(sede);
    this.activeTab.set('activas');
    this.saveError.set(null);
    this.saveSuccess.set(null);
    this.folioQuery = '';
    this.folioError.set('');
    this.folioResult.set(null);
    if (sede.municipio) {
      this.formMunicipio = sede.municipio;
    }
  }

  backToSedesList(): void {
    this.selectedSede.set(null);
    this.saveError.set(null);
    this.saveSuccess.set(null);
  }

  campaignCountForSede(idSede: number): number {
    return this.allCampaigns().filter((c) => c.idSede === idSede).length;
  }

  toggleReq(req: string): void {
    this.formRequisitos = this.formRequisitos.includes(req)
      ? this.formRequisitos.filter((r) => r !== req)
      : [...this.formRequisitos, req];
  }

  saveCampaign(): void {
    const idSede = this.activeSedeId();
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
        direccion: this.formDireccion.trim() || this.activeSedeName(),
        fecha: this.formFecha,
        horaInicio: this.formHoraInicio,
        horaFin: this.formHoraFin,
        costo: this.formCosto,
        cuota: this.formCuota,
        total: Number(this.formCupo) || 30,
        requisitos: this.formRequisitos,
        asDraft: false,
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
          this.saveError.set(
            err.error?.message || err.error || 'Error al publicar la campaña en MySQL.',
          );
        },
      });
  }

  toggleCupo(id: number): void {
    this.campaignsService.toggleSedeCampaignCupo(id).subscribe();
  }

  startEditSchedule(campaign: SedeCampaign): void {
    this.editingScheduleId.set(campaign.id);
    this.scheduleError.set('');
    this.editFecha = campaign.fecha;
    this.editHoraInicio = campaign.horaInicio;
    this.editHoraFin = campaign.horaFin;
  }

  cancelEditSchedule(): void {
    this.editingScheduleId.set(null);
    this.scheduleError.set('');
  }

  saveSchedule(id: number): void {
    if (!this.editFecha || !this.editHoraInicio || !this.editHoraFin) return;
    this.savingSchedule.set(true);
    this.scheduleError.set('');

    this.campaignsService
      .updateSedeCampaignSchedule(id, {
        fecha: this.editFecha,
        horaInicio: this.editHoraInicio,
        horaFin: this.editHoraFin,
      })
      .subscribe({
        next: () => {
          this.savingSchedule.set(false);
          this.editingScheduleId.set(null);
        },
        error: (err) => {
          this.savingSchedule.set(false);
          this.scheduleError.set(
            err?.error?.message || 'No se pudo actualizar la fecha u horario.',
          );
        },
      });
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

  cambiarEstadoFolio(estado: 'ATENDIDA' | 'CANCELADA' | 'NO_ASISTIO'): void {
    const actual = this.folioResult();
    if (!actual?.folio) return;

    this.campaignsService.updateCitaEstado(actual.folio, estado).subscribe({
      next: (res) => {
        this.folioResult.set({ ...actual, estado: res.estado });
      },
    });
  }

  logout(): void {
    this.authService.logout();
  }
}
