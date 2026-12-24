import { Routes } from '@angular/router';

export const DEV_ROUTES: Routes = [
  {
    path: 'dev/design-system',
    title: 'Design System · CRT (desarrollo)',
    loadComponent: () => import('./design-system/design-system').then((m) => m.DesignSystem),
  },
];
