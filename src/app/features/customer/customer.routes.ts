import { Routes } from '@angular/router';
import { CheckoutApi } from '@api/checkout.api';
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
        path: 'verificacion',
        title: 'Verificación · CRT',
        canActivate: [customerAuthGuard],
        loadComponent: () => import('./verification/verification').then((m) => m.Verification),
      },
      {
        path: 'seguridad',
        title: 'Seguridad · CRT',
        canActivate: [customerAuthGuard],
        loadComponent: () => import('./security/security').then((m) => m.Security),
      },
      {
        path: 'compras',
        title: 'Mis compras · CRT',
        canActivate: [customerAuthGuard],
        loadComponent: () => import('./purchases/purchases').then((m) => m.Purchases),
      },
      {
        path: 'compras/:id',
        title: 'Detalle de compra · CRT',
        canActivate: [customerAuthGuard],
        loadComponent: () => import('./purchases/purchase-detail').then((m) => m.PurchaseDetail),
      },
      {
        path: 'tickets',
        title: 'Mis boletos · CRT',
        canActivate: [customerAuthGuard],
        loadComponent: () => import('./tickets/tickets').then((m) => m.Tickets),
      },
      {
        path: 'reclamar',
        title: 'Agregar compra · CRT',
        canActivate: [customerAuthGuard],
        providers: [CheckoutApi],
        loadComponent: () => import('./claim/claim').then((m) => m.ClaimPurchase),
      },
      {
        path: 'login',
        title: 'Ingresar · CRT',
        canActivate: [customerGuestGuard],
        loadComponent: () => import('./login/login').then((m) => m.CustomerLogin),
      },
      {
        path: 'registro',
        title: 'Crear cuenta · CRT',
        canActivate: [customerGuestGuard],
        loadComponent: () => import('./register/register').then((m) => m.Register),
      },
      {
        path: 'recuperar',
        title: 'Recuperar contraseña · CRT',
        canActivate: [customerGuestGuard],
        loadComponent: () => import('./recovery/recovery').then((m) => m.Recovery),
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
