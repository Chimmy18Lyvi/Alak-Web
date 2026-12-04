import { Routes } from '@angular/router';
import { roleGuard } from './core/guards/role.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/landing/landing.component').then((m) => m.LandingComponent),
    title: "Alak' — Salud Animal Comunitaria",
  },
  {
    path: 'admin',
    canActivate: [roleGuard(['ADMINISTRADOR_GENERAL'])],
    loadComponent: () =>
      import('./features/admin/admin-panel.component').then((m) => m.AdminPanelComponent),
    title: "Alak' — Panel de Administración",
  },
  {
    path: 'moderacion',
    canActivate: [roleGuard(['ADMINISTRADOR_GENERAL'])],
    loadComponent: () =>
      import('./features/moderation/moderation-panel.component').then(
        (m) => m.ModerationPanelComponent,
      ),
    title: "Alak' — Moderación y Auditoría",
  },
  {
    path: 'sede',
    canActivate: [roleGuard(['REPRESENTANTE_DE_SEDE', 'ADMINISTRADOR_GENERAL'])],
    loadComponent: () =>
      import('./features/sede/sede-panel.component').then((m) => m.SedePanelComponent),
    title: "Alak' — Panel de Sede",
  },
  {
    path: 'mis-citas',
    canActivate: [
      roleGuard(['USUARIO_REGISTRADO', 'REPRESENTANTE_DE_SEDE', 'ADMINISTRADOR_GENERAL']),
    ],
    loadComponent: () =>
      import('./features/mis-citas/mis-citas.component').then((m) => m.MisCitasComponent),
    title: "Alak' — Mis Citas",
  },
  {
    path: '**',
    redirectTo: '',
  },
];
