import { Routes } from '@angular/router';

// Scaffolding only: no authentication, guards or data until FE-MP-02.
export const CUSTOMER_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('@layouts/customer-layout/customer-layout').then((m) => m.CustomerLayout),
    children: [
      {
        path: '',
        title: 'Mi cuenta · CRT',
        loadComponent: () => import('./account-home/account-home').then((m) => m.AccountHome),
      },
      { path: '**', redirectTo: '' },
    ],
  },
];
