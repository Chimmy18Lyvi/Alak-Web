import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/landing/landing.component').then((m) => m.LandingComponent),
    title: "Alak' — Salud Animal Comunitaria",
  },
  {
    path: 'admin',
    loadComponent: () =>
      import('./features/admin/admin-panel.component').then((m) => m.AdminPanelComponent),
    title: "Alak' — Panel de Administración",
  },
  {
    path: 'moderacion',
    loadComponent: () =>
      import('./features/moderation/moderation-panel.component').then(
        (m) => m.ModerationPanelComponent,
      ),
    title: "Alak' — Moderación y Auditoría",
  },
  {
    path: 'sede',
    loadComponent: () =>
      import('./features/sede/sede-panel.component').then((m) => m.SedePanelComponent),
    title: "Alak' — Panel de Sede",
  },
  {
    path: '**',
    redirectTo: '',
  },
];
