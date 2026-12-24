import { Routes } from '@angular/router';
import { adminAuthGuard, adminGuestGuard } from '@core/auth/guards';

// Modules that need a permission add: canActivate: [adminAuthGuard, permissionGuard('x.read')].
export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('@layouts/admin-layout/admin-layout').then((m) => m.AdminLayout),
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Administración · CRT',
        canActivate: [adminAuthGuard],
        loadComponent: () => import('./admin-home/admin-home').then((m) => m.AdminHome),
      },
      {
        path: 'login',
        title: 'Acceso administrativo · CRT',
        canActivate: [adminGuestGuard],
        loadComponent: () => import('./login/login').then((m) => m.AdminLogin),
      },
      {
        path: 'forbidden',
        title: 'Acceso denegado · CRT',
        canActivate: [adminAuthGuard],
        loadComponent: () => import('./forbidden/forbidden').then((m) => m.Forbidden),
      },
      {
        path: 'unavailable',
        title: 'Servicio no disponible · CRT',
        loadComponent: () => import('./unavailable/unavailable').then((m) => m.AdminUnavailable),
      },
      { path: '**', redirectTo: '' },
    ],
  },
];
