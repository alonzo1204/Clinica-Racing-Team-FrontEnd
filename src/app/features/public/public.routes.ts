import { Routes } from '@angular/router';

export const PUBLIC_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('@layouts/public-layout/public-layout').then((m) => m.PublicLayout),
    children: [
      {
        path: '',
        title: 'Clínica Racing Team',
        loadComponent: () => import('./home/home').then((m) => m.Home),
      },
      {
        path: '**',
        title: 'Página no encontrada · CRT',
        loadComponent: () => import('./not-found/not-found').then((m) => m.NotFound),
      },
    ],
  },
];
