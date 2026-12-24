import { Routes } from '@angular/router';

// Scaffolding only: no authentication, guards or data until FE-MP-02.
export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('@layouts/admin-layout/admin-layout').then((m) => m.AdminLayout),
    children: [
      {
        path: '',
        title: 'Administración · CRT',
        loadComponent: () => import('./admin-home/admin-home').then((m) => m.AdminHome),
      },
      { path: '**', redirectTo: '' },
    ],
  },
];
