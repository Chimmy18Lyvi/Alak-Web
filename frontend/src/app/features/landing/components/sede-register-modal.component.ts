import { CommonModule } from '@angular/common';
import {
  Component,
  EventEmitter,
  HostListener,
  Input,
  OnDestroy,
  OnInit,
  Output,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { SERVICIOS_SEDE_OPCIONES, TIPOS_SEDE_OPCIONES } from '../../../core/constants';
import { CampaignsService, SedesService } from '../../../core/services';

@Component({
  selector: 'app-sede-register-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div
      class="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-charcoal/60 backdrop-blur-[6px]"
      (click)="closed.emit()"
    >
      <div
        class="bg-cream-light w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl border border-border shadow-2xl overflow-y-auto max-h-[90vh]"
        (click)="$event.stopPropagation()"
      >
        <div class="flex justify-center pt-3 sm:hidden">
          <div class="w-10 h-1 rounded-full bg-border-warm"></div>
        </div>
        <div class="h-1.5 bg-gradient-to-r from-sage to-sage-mid"></div>

        @if (submitted()) {
          <div class="px-6 py-10 text-center">
            <div
              class="w-16 h-16 rounded-full bg-sage-tint border-2 border-sage-mid flex items-center justify-center mx-auto mb-4"
            >
              <svg class="w-8 h-8 text-sage" fill="none" viewBox="0 0 32 32">
                <path
                  d="M6 16L12 22L26 8"
                  stroke="currentColor"
                  stroke-width="2.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </div>
            <h3 class="font-800 text-charcoal text-xl mb-2">¡Solicitud enviada!</h3>
            <p class="text-sm text-muted mb-6">
              Revisaremos tu documentación en 3–5 días hábiles. También creamos tu cuenta de gestor
              con <strong class="text-charcoal">{{ email }}</strong> para que puedas iniciar sesión.
            </p>
            <button
              type="button"
              (click)="closed.emit()"
              class="px-6 py-2.5 rounded-xl bg-sage text-white font-600 text-sm hover:bg-sage-dark transition-colors cursor-pointer"
            >
              Cerrar
            </button>
          </div>
        } @else {
          <div class="px-5 pt-4 pb-2 flex items-center justify-between">
            <div>
              <h2 class="font-800 text-charcoal text-lg">Registrar sede</h2>
              <p class="text-xs text-muted">Paso {{ step() }} de 2</p>
            </div>
            <button
              type="button"
              (click)="closed.emit()"
              aria-label="Cerrar modal"
              class="w-8 h-8 rounded-full bg-cream-surface flex items-center justify-center hover:bg-border transition-colors cursor-pointer"
            >
              <svg class="w-4 h-4 text-charcoal-light" fill="none" viewBox="0 0 16 16">
                <path
                  d="M4 4L12 12M12 4L4 12"
                  stroke="currentColor"
                  stroke-width="1.5"
                  stroke-linecap="round"
                />
              </svg>
            </button>
          </div>

          <div class="px-5 mb-4">
            <div class="flex gap-1.5">
              <div class="flex-1 h-1.5 rounded-full bg-sage"></div>
              <div
                class="flex-1 h-1.5 rounded-full transition-colors"
                [ngClass]="step() === 2 ? 'bg-sage' : 'bg-border'"
              ></div>
            </div>
          </div>

          <div class="px-5 pb-5 space-y-3">
            @if (error()) {
              <p
                class="text-xs text-coral bg-[#FEF0ED] border border-[#F5C5BB] rounded-lg px-3 py-2"
              >
                {{ error() }}
              </p>
            }

            @if (step() === 1) {
              <div>
                <label class="text-xs font-600 text-charcoal-light block mb-1">
                  Nombre de la organización o clínica <span class="text-terracotta">*</span>
                </label>
                <input
                  [(ngModel)]="orgName"
                  (ngModelChange)="error.set('')"
                  placeholder="Ej. Clínica Veterinaria Los Pinos"
                  class="w-full px-3.5 py-2.5 rounded-xl border border-border bg-cream text-sm focus:outline-none focus:ring-2 focus:ring-terracotta"
                />
              </div>

              <div>
                <label class="text-xs font-600 text-charcoal-light block mb-1">
                  Dirección de la sede <span class="text-terracotta">*</span>
                </label>
                <input
                  [(ngModel)]="address"
                  (ngModelChange)="error.set('')"
                  placeholder="Calle, número, colonia"
                  class="w-full px-3.5 py-2.5 rounded-xl border border-border bg-cream text-sm focus:outline-none focus:ring-2 focus:ring-terracotta"
                />
              </div>

              <div>
                <label class="text-xs font-600 text-charcoal-light block mb-1">
                  Tipo de sede <span class="text-terracotta">*</span>
                </label>
                <select
                  [(ngModel)]="type"
                  (ngModelChange)="error.set('')"
                  class="w-full px-3.5 py-2.5 rounded-xl border border-border bg-cream text-sm focus:outline-none focus:ring-2 focus:ring-terracotta cursor-pointer"
                >
                  <option value="">Seleccionar...</option>
                  @for (t of tiposSede; track t) {
                    <option [value]="t">{{ t }}</option>
                  }
                </select>
              </div>

              <div>
                <label class="text-xs font-600 text-charcoal-light block mb-1">
                  Municipio <span class="text-terracotta">*</span>
                </label>
                <select
                  [(ngModel)]="municipio"
                  (ngModelChange)="error.set('')"
                  class="w-full px-3.5 py-2.5 rounded-xl border border-border bg-cream text-sm focus:outline-none focus:ring-2 focus:ring-terracotta cursor-pointer"
                >
                  <option value="">Seleccionar municipio...</option>
                  @for (m of availableMunicipios(); track m) {
                    <option [value]="m">{{ m }}</option>
                  }
                </select>
              </div>

              <button
                type="button"
                (click)="goStep2()"
                class="w-full py-2.5 rounded-xl bg-sage text-white font-600 text-sm hover:bg-sage-dark transition-colors cursor-pointer mt-1"
              >
                Continuar →
              </button>
            } @else {
              <div>
                <label class="text-xs font-600 text-charcoal-light block mb-1">
                  Nombre del responsable <span class="text-terracotta">*</span>
                </label>
                <input
                  [(ngModel)]="contactName"
                  (ngModelChange)="error.set('')"
                  placeholder="Dr. / Dra. Nombre Apellido"
                  class="w-full px-3.5 py-2.5 rounded-xl border border-border bg-cream text-sm focus:outline-none focus:ring-2 focus:ring-terracotta"
                />
              </div>

              <div>
                <label class="text-xs font-600 text-charcoal-light block mb-1">
                  Cédula profesional <span class="text-terracotta">*</span>
                </label>
                <input
                  [(ngModel)]="cedula"
                  (ngModelChange)="error.set('')"
                  placeholder="Ej. 12345678"
                  class="w-full px-3.5 py-2.5 rounded-xl border border-border bg-cream text-sm focus:outline-none focus:ring-2 focus:ring-terracotta"
                />
              </div>

              <div>
                <p class="text-xs font-600 text-charcoal-light mb-1.5">Servicios que ofrecerá</p>
                <div class="flex flex-wrap gap-2">
                  @for (s of serviciosSede; track s) {
                    <button
                      type="button"
                      (click)="toggleService(s)"
                      class="px-3 py-1.5 rounded-lg text-xs font-600 border transition-all cursor-pointer"
                      [ngClass]="
                        services.includes(s)
                          ? 'bg-sage border-sage text-white'
                          : 'bg-cream border-border text-charcoal-light hover:border-sage-mid'
                      "
                    >
                      {{ s }}
                    </button>
                  }
                </div>
              </div>

              <div class="grid grid-cols-2 gap-2.5">
                <div>
                  <label class="text-xs font-600 text-charcoal-light block mb-1">
                    Teléfono <span class="text-terracotta">*</span>
                  </label>
                  <input
                    type="tel"
                    [(ngModel)]="phone"
                    (ngModelChange)="error.set('')"
                    placeholder="33 0000 0000"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-border bg-cream text-sm focus:outline-none focus:ring-2 focus:ring-terracotta"
                  />
                </div>
                <div>
                  <label class="text-xs font-600 text-charcoal-light block mb-1">
                    Correo <span class="text-terracotta">*</span>
                  </label>
                  <input
                    type="email"
                    [(ngModel)]="email"
                    (ngModelChange)="error.set('')"
                    placeholder="sede&#64;ejemplo.mx"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-border bg-cream text-sm focus:outline-none focus:ring-2 focus:ring-terracotta"
                  />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-2.5">
                <div>
                  <label class="text-xs font-600 text-charcoal-light block mb-1">
                    Contraseña <span class="text-terracotta">*</span>
                  </label>
                  <input
                    type="password"
                    [(ngModel)]="password"
                    (ngModelChange)="error.set('')"
                    placeholder="••••••••"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-border bg-cream text-sm focus:outline-none focus:ring-2 focus:ring-terracotta"
                  />
                </div>
                <div>
                  <label class="text-xs font-600 text-charcoal-light block mb-1">
                    Confirmar <span class="text-terracotta">*</span>
                  </label>
                  <input
                    type="password"
                    [(ngModel)]="confirmPassword"
                    (ngModelChange)="error.set('')"
                    placeholder="••••••••"
                    class="w-full px-3.5 py-2.5 rounded-xl border border-border bg-cream text-sm focus:outline-none focus:ring-2 focus:ring-terracotta"
                  />
                </div>
              </div>

              <label class="flex items-start gap-2 pt-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  [(ngModel)]="aceptaPolitica"
                  (ngModelChange)="error.set('')"
                  class="mt-0.5 rounded border-border text-sage focus:ring-sage"
                />
                <span class="text-[11px] text-charcoal-light leading-snug">
                  Acepto el aviso de privacidad y las políticas de uso de Alak'.
                </span>
              </label>

              <div class="flex gap-2.5 pt-1">
                <button
                  type="button"
                  (click)="step.set(1); error.set('')"
                  class="flex-1 py-2.5 rounded-xl border-2 border-border text-muted font-600 text-sm hover:border-terracotta hover:text-terracotta transition-colors cursor-pointer"
                >
                  ← Atrás
                </button>
                <button
                  type="button"
                  [disabled]="submitting()"
                  (click)="submit()"
                  class="flex-1 py-2.5 rounded-xl bg-terracotta text-white font-700 text-sm hover:bg-terracotta-dark transition-colors cursor-pointer disabled:opacity-50"
                >
                  {{ submitting() ? 'Enviando...' : 'Enviar solicitud' }}
                </button>
              </div>
            }
          </div>
        }
      </div>
    </div>
  `,
})
export class SedeRegisterModalComponent implements OnInit, OnDestroy {
  private readonly sedesService = inject(SedesService);
  private readonly campaignsService = inject(CampaignsService);
  private sub?: Subscription;

  @Input() municipiosOptions: string[] = [];
  @Output() closed = new EventEmitter<void>();

  readonly tiposSede = TIPOS_SEDE_OPCIONES;
  readonly serviciosSede = SERVICIOS_SEDE_OPCIONES;
  readonly apiMunicipios = signal<string[]>([]);

  readonly step = signal<1 | 2>(1);
  readonly submitting = signal(false);
  readonly submitted = signal(false);
  readonly error = signal('');

  orgName = '';
  address = '';
  type = '';
  municipio = '';
  contactName = '';
  cedula = '';
  services: string[] = [];
  phone = '';
  email = '';
  password = '';
  confirmPassword = '';
  aceptaPolitica = true;

  ngOnInit(): void {
    this.sub = this.campaignsService.municipios$.subscribe((list) => {
      this.apiMunicipios.set(list);
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  @HostListener('window:keydown.escape')
  onEscape(): void {
    this.closed.emit();
  }

  availableMunicipios(): string[] {
    const source = this.municipiosOptions.length > 0 ? this.municipiosOptions : this.apiMunicipios();
    return source.filter((m) => !m.toLowerCase().includes('todos'));
  }

  toggleService(service: string): void {
    this.services = this.services.includes(service)
      ? this.services.filter((x) => x !== service)
      : [...this.services, service];
  }

  goStep2(): void {
    if (!this.orgName.trim() || !this.address.trim() || !this.type || !this.municipio) {
      this.error.set('Por favor completa todos los campos obligatorios del paso 1.');
      return;
    }
    this.error.set('');
    this.step.set(2);
  }

  submit(): void {
    if (
      !this.contactName.trim() ||
      !this.cedula.trim() ||
      !this.phone.trim() ||
      !this.email.trim() ||
      !this.password ||
      !this.confirmPassword
    ) {
      this.error.set('Por favor completa todos los campos obligatorios, incluyendo contraseña.');
      return;
    }

    if (this.password.length < 6) {
      this.error.set('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    if (this.password !== this.confirmPassword) {
      this.error.set('Las contraseñas no coinciden.');
      return;
    }

    if (!this.aceptaPolitica) {
      this.error.set('Debes aceptar el aviso de privacidad para registrar la sede.');
      return;
    }

    this.error.set('');
    this.submitting.set(true);

    this.sedesService
      .registerSede({
        orgName: this.orgName.trim(),
        type: this.type,
        address: this.address.trim(),
        municipio: this.municipio,
        phone: this.phone.trim(),
        email: this.email.trim(),
        cedula: this.cedula.trim(),
        services: this.services,
        contactName: this.contactName.trim(),
        password: this.password,
        confirmPassword: this.confirmPassword,
        aceptaPolitica: this.aceptaPolitica,
      })
      .subscribe({
        next: () => {
          this.submitting.set(false);
          this.submitted.set(true);
        },
        error: (err) => {
          this.submitting.set(false);
          this.error.set(err?.message || 'No se pudo enviar la solicitud de sede.');
        },
      });
  }
}
