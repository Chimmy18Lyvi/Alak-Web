import { CommonModule } from '@angular/common';
import { Component, EventEmitter, HostListener, Output, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthUser } from '../../../core/models';
import { AuthService } from '../../../core/services';

@Component({
  selector: 'app-login-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div
      class="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-charcoal/60 backdrop-blur-[6px]"
      (click)="closed.emit()"
    >
      <div
        class="bg-cream-light w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl border border-border shadow-2xl overflow-y-auto max-h-[92vh]"
        (click)="$event.stopPropagation()"
      >
        <div class="flex justify-center pt-3 sm:hidden">
          <div class="w-10 h-1 rounded-full bg-border-warm"></div>
        </div>
        <div class="h-1.5 bg-gradient-to-r from-terracotta to-coral"></div>

        @if (authenticatedUser(); as user) {
          <div class="px-6 py-10 text-center">
            <div class="text-5xl mb-4">🐾</div>
            <h3 class="font-800 text-charcoal text-xl mb-1">¡Bienvenido/a, {{ user.nombre }}!</h3>
            <p class="text-xs font-600 text-sage mb-3">{{ formatRol(user.rol) }}</p>
            <p class="text-sm text-muted mb-6">
              Has iniciado sesión correctamente en Alak'.
            </p>

            <div class="space-y-2.5">
              @if (user.rol === 'ADMINISTRADOR_GENERAL') {
                <button
                  type="button"
                  (click)="goToPanel('/admin')"
                  class="w-full py-3 rounded-xl bg-sage text-white font-700 hover:bg-sage-dark transition-colors cursor-pointer"
                >
                  Ir al Panel Admin
                </button>
              } @else if (user.rol === 'REPRESENTANTE_DE_SEDE') {
                <button
                  type="button"
                  (click)="goToPanel('/sede')"
                  class="w-full py-3 rounded-xl bg-sage text-white font-700 hover:bg-sage-dark transition-colors cursor-pointer"
                >
                  Ir al Panel de Sede
                </button>
              } @else {
                <button
                  type="button"
                  (click)="goToPanel('/mis-citas')"
                  class="w-full py-3 rounded-xl bg-sage text-white font-700 hover:bg-sage-dark transition-colors cursor-pointer"
                >
                  Ver mis citas
                </button>
              }
              <button
                type="button"
                (click)="closed.emit()"
                class="w-full py-3 rounded-xl bg-terracotta text-white font-700 hover:bg-terracotta-dark transition-colors cursor-pointer"
              >
                Ir a las campañas
              </button>
            </div>
          </div>
        } @else {
          <!-- Header -->
          <div class="px-5 pt-5 pb-3 flex items-center justify-between">
            <div class="flex items-center gap-2.5">
              <div
                class="w-8 h-8 rounded-lg bg-gradient-to-br from-terracotta to-coral flex items-center justify-center"
              >
                <svg class="w-4 h-4 text-white" viewBox="0 0 24 24" fill="currentColor">
                  <ellipse cx="5.5" cy="8" rx="2" ry="2.8" />
                  <ellipse cx="10" cy="5.5" rx="2" ry="2.8" />
                  <ellipse cx="14" cy="5.5" rx="2" ry="2.8" />
                  <ellipse cx="18.5" cy="8" rx="2" ry="2.8" />
                  <path
                    d="M12 10c-3.5 0-6.5 2-6.5 5.5 0 2 1.5 3.5 3.5 3.5 1 0 2-.5 3-.5s2 .5 3 .5c2 0 3.5-1.5 3.5-3.5C18.5 12 15.5 10 12 10z"
                  />
                </svg>
              </div>
              <span class="font-800 text-charcoal">Alak'</span>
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

          <!-- Tabs -->
          <div class="px-5 mb-5">
            <div class="flex bg-cream-surface rounded-xl p-1">
              <button
                type="button"
                (click)="setTab('login')"
                class="flex-1 py-2 rounded-lg text-sm font-600 transition-all cursor-pointer"
                [ngClass]="
                  tab() === 'login'
                    ? 'bg-cream-light text-charcoal shadow-sm'
                    : 'text-muted hover:text-charcoal-light'
                "
              >
                Iniciar sesión
              </button>
              <button
                type="button"
                (click)="setTab('signup')"
                class="flex-1 py-2 rounded-lg text-sm font-600 transition-all cursor-pointer"
                [ngClass]="
                  tab() === 'signup'
                    ? 'bg-cream-light text-charcoal shadow-sm'
                    : 'text-muted hover:text-charcoal-light'
                "
              >
                Crear cuenta
              </button>
            </div>
          </div>

          <form (ngSubmit)="handleSubmit()" class="px-5 pb-5 space-y-3">
            @if (tab() === 'signup') {
              <div>
                <label class="text-xs font-600 text-charcoal-light block mb-1">
                  Nombre completo <span class="text-terracotta">*</span>
                </label>
                <input
                  [(ngModel)]="name"
                  name="name"
                  (ngModelChange)="clearMessages()"
                  type="text"
                  placeholder="Tu nombre"
                  required
                  class="w-full px-3.5 py-2.5 rounded-xl border border-border bg-cream text-sm focus:outline-none focus:ring-2 focus:ring-terracotta"
                />
              </div>
            }

            <div>
              <label class="text-xs font-600 text-charcoal-light block mb-1">
                Correo electrónico <span class="text-terracotta">*</span>
              </label>
              <input
                [(ngModel)]="email"
                name="email"
                (ngModelChange)="clearMessages()"
                type="email"
                placeholder="tu&#64;correo.com"
                required
                class="w-full px-3.5 py-2.5 rounded-xl border border-border bg-cream text-sm focus:outline-none focus:ring-2 focus:ring-terracotta"
              />
            </div>

            <div>
              <label class="text-xs font-600 text-charcoal-light block mb-1">
                Contraseña <span class="text-terracotta">*</span>
              </label>
              <input
                [(ngModel)]="password"
                name="password"
                (ngModelChange)="clearMessages()"
                type="password"
                placeholder="••••••••"
                required
                class="w-full px-3.5 py-2.5 rounded-xl border border-border bg-cream text-sm focus:outline-none focus:ring-2 focus:ring-terracotta"
              />
            </div>

            @if (tab() === 'signup') {
              <div>
                <label class="text-xs font-600 text-charcoal-light block mb-1">
                  Confirmar contraseña <span class="text-terracotta">*</span>
                </label>
                <input
                  [(ngModel)]="confirm"
                  name="confirm"
                  (ngModelChange)="clearMessages()"
                  type="password"
                  placeholder="••••••••"
                  required
                  class="w-full px-3.5 py-2.5 rounded-xl border border-border bg-cream text-sm focus:outline-none focus:ring-2 focus:ring-terracotta"
                />
              </div>

              <label class="flex items-start gap-2 pt-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  [(ngModel)]="aceptaPolitica"
                  name="aceptaPolitica"
                  (ngModelChange)="clearMessages()"
                  class="mt-0.5 rounded border-border text-terracotta focus:ring-terracotta"
                />
                <span class="text-[11px] text-charcoal-light leading-snug">
                  Acepto el aviso de privacidad y las políticas de uso de Alak'.
                </span>
              </label>
            }

            @if (error()) {
              <p
                class="text-xs text-coral bg-[#FEF0ED] border border-[#F5C5BB] rounded-lg px-3 py-2"
              >
                {{ error() }}
              </p>
            }

            @if (infoMessage()) {
              <p
                class="text-xs text-sage bg-sage-tint border border-sage-border rounded-lg px-3 py-2"
              >
                {{ infoMessage() }}
              </p>
            }

            @if (tab() === 'login') {
              <div class="text-right">
                <button
                  type="button"
                  (click)="showForgotHint()"
                  class="text-xs text-terracotta hover:underline cursor-pointer"
                >
                  ¿Olvidaste tu contraseña?
                </button>
              </div>
            }

            <button
              type="submit"
              [disabled]="submitting()"
              class="w-full py-3 rounded-xl bg-terracotta text-white font-700 text-sm hover:bg-terracotta-dark active:scale-[0.98] transition-all cursor-pointer mt-1 disabled:opacity-50"
            >
              @if (submitting()) {
                {{ tab() === 'login' ? 'Ingresando...' : 'Creando cuenta...' }}
              } @else {
                {{ tab() === 'login' ? 'Entrar a mi cuenta' : 'Crear cuenta gratuita' }}
              }
            </button>

            <div class="relative flex items-center gap-3 py-1">
              <div class="flex-1 h-px bg-border"></div>
              <span class="text-[10px] text-muted font-600 uppercase tracking-widest">o</span>
              <div class="flex-1 h-px bg-border"></div>
            </div>

            <!-- ¿Eres veterinaria/sede? -->
            <button
              type="button"
              (click)="switchToSede()"
              class="w-full py-2.5 rounded-xl border-2 border-sage text-sage text-sm font-600 hover:bg-sage hover:text-white transition-colors cursor-pointer"
            >
              ¿Eres veterinaria o sede? Regístrate aquí
            </button>
          </form>
        }
      </div>
    </div>
  `,
})
export class LoginModalComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  @Output() closed = new EventEmitter<void>();
  @Output() switchToSedeRegister = new EventEmitter<void>();

  readonly tab = signal<'login' | 'signup'>('login');
  readonly submitting = signal(false);
  readonly error = signal('');
  readonly infoMessage = signal('');
  readonly authenticatedUser = signal<AuthUser | null>(null);

  name = '';
  email = '';
  password = '';
  confirm = '';
  aceptaPolitica = true;

  @HostListener('window:keydown.escape')
  onEscape(): void {
    this.closed.emit();
  }

  setTab(next: 'login' | 'signup'): void {
    this.tab.set(next);
    this.clearMessages();
  }

  clearMessages(): void {
    this.error.set('');
    this.infoMessage.set('');
  }

  showForgotHint(): void {
    this.error.set('');
    this.infoMessage.set(
      'Para recuperar tu acceso, escribe a soporte@alak.mx desde tu correo registrado.',
    );
  }

  switchToSede(): void {
    this.closed.emit();
    this.switchToSedeRegister.emit();
  }

  goToPanel(path: string): void {
    this.closed.emit();
    this.router.navigateByUrl(path);
  }

  handleSubmit(): void {
    this.clearMessages();

    if (this.tab() === 'login') {
      if (!this.email.trim() || !this.password) {
        this.error.set('Por favor completa todos los campos.');
        return;
      }

      this.submitting.set(true);
      this.authService
        .login({
          correo: this.email.trim(),
          contrasena: this.password,
        })
        .subscribe({
          next: (res) => {
            this.submitting.set(false);
            this.authenticatedUser.set(res.usuario);
          },
          error: (err) => {
            this.submitting.set(false);
            this.error.set(err?.error?.message || 'Correo o contraseña incorrectos.');
          },
        });
      return;
    }

    if (!this.name.trim() || !this.email.trim() || !this.password || !this.confirm) {
      this.error.set('Por favor completa todos los campos.');
      return;
    }

    if (this.password.length < 6) {
      this.error.set('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    if (this.password !== this.confirm) {
      this.error.set('Las contraseñas no coinciden.');
      return;
    }

    if (!this.aceptaPolitica) {
      this.error.set('Debes aceptar la política de privacidad para crear tu cuenta.');
      return;
    }

    this.submitting.set(true);
    this.authService
      .register({
        nombre: this.name.trim(),
        correo: this.email.trim(),
        contrasena: this.password,
        confirmarContrasena: this.confirm,
        aceptaPolitica: this.aceptaPolitica,
      })
      .subscribe({
        next: (res) => {
          this.submitting.set(false);
          this.authenticatedUser.set(res.usuario);
        },
        error: (err) => {
          this.submitting.set(false);
          this.error.set(err?.error?.message || 'No se pudo crear la cuenta.');
        },
      });
  }

  formatRol(rol: AuthUser['rol']): string {
    switch (rol) {
      case 'ADMINISTRADOR_GENERAL':
        return 'Administrador General';
      case 'REPRESENTANTE_DE_SEDE':
        return 'Representante de Sede';
      default:
        return 'Ciudadano Registrado';
    }
  }
}
