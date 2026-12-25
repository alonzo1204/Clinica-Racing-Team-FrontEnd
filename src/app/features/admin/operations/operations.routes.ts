import { Routes } from '@angular/router';
import { permissionGuard } from '@core/auth/guards';

export const AUTOMATION_ROUTES: Routes = [
  {
    path: '',
    title: 'Automatización · CRT',
    canActivate: [permissionGuard('automation.read')],
    loadComponent: () => import('./automation').then((m) => m.AutomationCenter),
  },
  {
    path: 'monitoreo',
    title: 'Monitoreo · CRT',
    canActivate: [permissionGuard('automation.read')],
    loadComponent: () => import('./monitoring').then((m) => m.Monitoring),
  },
];
