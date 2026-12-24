import { Routes } from '@angular/router';
import { DEV_ROUTES } from './dev/dev.routes';

// The public area goes last: it owns the '**' fallback.
export const routes: Routes = [
  {
    path: 'account',
    loadChildren: () => import('@features/customer/customer.routes').then((m) => m.CUSTOMER_ROUTES),
  },
  {
    path: 'admin',
    loadChildren: () => import('@features/admin/admin.routes').then((m) => m.ADMIN_ROUTES),
  },
  // Empty in production builds (see angular.json fileReplacements).
  ...DEV_ROUTES,
  {
    path: '',
    loadChildren: () => import('@features/public/public.routes').then((m) => m.PUBLIC_ROUTES),
  },
];
