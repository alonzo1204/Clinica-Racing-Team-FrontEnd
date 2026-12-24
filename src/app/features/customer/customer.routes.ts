import { Routes } from '@angular/router';
import { customerAuthGuard, customerGuestGuard } from '@core/auth/guards';

export const CUSTOMER_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('@layouts/customer-layout/customer-layout').then((m) => m.CustomerLayout),
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'Mi cuenta · CRT',
        canActivate: [customerAuthGuard],
        loadComponent: () => import('./account-home/account-home').then((m) => m.AccountHome),
      },
      {
        path: 'login',
        title: 'Ingresar · CRT',
        canActivate: [customerGuestGuard],
        loadComponent: () => import('./login/login').then((m) => m.CustomerLogin),
      },
      {
        path: 'unavailable',
        title: 'Servicio no disponible · CRT',
        loadComponent: () => import('./unavailable/unavailable').then((m) => m.CustomerUnavailable),
      },
      { path: '**', redirectTo: '' },
    ],
  },
];
