import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <router-outlet />

    <!-- Floating route switcher -->
    <nav
      aria-label="Selector de vista"
      class="fixed bottom-5 left-1/2 -translate-x-1/2 z-[200] flex items-center gap-1.5 bg-charcoal/95 backdrop-blur-md border border-white/10 rounded-2xl px-2 py-1.5 shadow-2xl"
    >
      <span class="text-[9px] font-700 text-white/30 uppercase tracking-widest px-1.5">
        Vista:
      </span>
      @for (item of navItems; track item.path) {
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
  `,
})
export class AppComponent {
  readonly navItems = [
    { path: '/', label: '🏠 Landing', exact: true },
    { path: '/admin', label: '🛡 Admin', exact: false },
    { path: '/sede', label: '🐾 Sede', exact: false },
    { path: '/moderacion', label: '🔍 Moderación', exact: false },
  ];
}
