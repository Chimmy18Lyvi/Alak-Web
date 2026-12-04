import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { UserRole } from './core/models';
import { AuthService } from './core/services';

interface NavItem {
  path: string;
  label: string;
  exact: boolean;
  roles: UserRole[];
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <router-outlet />

    <!-- Floating route switcher (visible solo para Admin y Representante de Sede) -->
    @if (visibleNavItems().length > 0) {
      <nav
        aria-label="Selector de vista"
        class="fixed bottom-5 left-1/2 -translate-x-1/2 z-[200] flex items-center gap-1.5 bg-charcoal/95 backdrop-blur-md border border-white/10 rounded-2xl px-2 py-1.5 shadow-2xl"
      >
        <span class="text-[9px] font-700 text-white/30 uppercase tracking-widest px-1.5">
          Vista:
        </span>
        @for (item of visibleNavItems(); track item.path) {
          <a
            [routerLink]="item.path"
            routerLinkActive="bg-terracotta text-white"
            [routerLinkActiveOptions]="{ exact: item.exact }"
            class="px-3 py-1.5 rounded-xl text-xs font-700 text-white/60 hover:text-white hover:bg-white/10 transition-all whitespace-nowrap"
          >
            {{ item.label }}
          </a>
        }
      </nav>
    }
  `,
})
export class AppComponent {
  private readonly authService = inject(AuthService);

  private readonly navItems: NavItem[] = [
    {
      path: '/',
      label: '🏠 Landing',
      exact: true,
      roles: ['ADMINISTRADOR_GENERAL', 'REPRESENTANTE_DE_SEDE'],
    },
    {
      path: '/admin',
      label: '🛡 Admin',
      exact: false,
      roles: ['ADMINISTRADOR_GENERAL'],
    },
    {
      path: '/sede',
      label: '🐾 Sedes',
      exact: false,
      roles: ['ADMINISTRADOR_GENERAL', 'REPRESENTANTE_DE_SEDE'],
    },
    {
      path: '/moderacion',
      label: '🔍 Moderación',
      exact: false,
      roles: ['ADMINISTRADOR_GENERAL'],
    },
  ];

  readonly visibleNavItems = computed(() => {
    if (!this.authService.isAuthenticated()) {
      return [];
    }
    const rol = this.authService.currentUser()?.rol;
    if (!rol || rol === 'USUARIO_REGISTRADO') {
      return [];
    }
    return this.navItems.filter((item) => item.roles.includes(rol));
  });
}
