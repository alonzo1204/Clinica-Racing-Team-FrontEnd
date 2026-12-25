import { provideHttpClient, withInterceptors, withXhr } from '@angular/common/http';
import { Routes } from '@angular/router';
import { AdminUploadApi } from '@api/admin/admin-media.api';
import { adminAuthGuard, adminGuestGuard, permissionGuard } from '@core/auth/guards';
import { authInterceptor } from '@core/http/auth.interceptor';
import { errorInterceptor } from '@core/http/error.interceptor';
import { resilienceInterceptor } from '@core/http/resilience.interceptor';

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    // XHR is only needed here, for real upload progress.
    providers: [
      provideHttpClient(
        withXhr(),
        withInterceptors([errorInterceptor, authInterceptor, resilienceInterceptor]),
      ),
      AdminUploadApi,
    ],
    loadComponent: () => import('@layouts/admin-layout/admin-layout').then((m) => m.AdminLayout),
    children: [
      {
        path: 'login',
        title: 'Acceso administrativo · CRT',
        canActivate: [adminGuestGuard],
        loadComponent: () => import('./login/login').then((m) => m.AdminLogin),
      },
      {
        path: 'unavailable',
        title: 'Servicio no disponible · CRT',
        loadComponent: () => import('./unavailable/unavailable').then((m) => m.AdminUnavailable),
      },
      {
        path: '',
        canActivate: [adminAuthGuard],
        children: [
          {
            path: '',
            pathMatch: 'full',
            title: 'Administración · CRT',
            loadComponent: () => import('./dashboard/dashboard').then((m) => m.AdminDashboard),
          },
          {
            path: 'forbidden',
            title: 'Acceso denegado · CRT',
            loadComponent: () => import('./forbidden/forbidden').then((m) => m.Forbidden),
          },
          {
            path: 'multimedia',
            title: 'Multimedia · CRT',
            canActivate: [permissionGuard('media.read')],
            loadComponent: () => import('./media/media-library').then((m) => m.MediaLibrary),
          },
          {
            path: 'configuracion',
            loadChildren: () => import('./settings/settings.routes').then((m) => m.SETTINGS_ROUTES),
          },
          {
            path: 'contenido',
            loadChildren: () => import('./content/content.routes').then((m) => m.CONTENT_ROUTES),
          },
          {
            path: 'catalogo',
            loadChildren: () => import('./products/product.routes').then((m) => m.PRODUCT_ROUTES),
          },
          {
            path: 'motocicletas',
            loadChildren: () =>
              import('./motorcycles/motorcycle.routes').then((m) => m.MOTORCYCLE_ROUTES),
          },
          {
            path: 'promociones',
            loadChildren: () =>
              import('./promotions/promotion.routes').then((m) => m.PROMOTION_ROUTES),
          },
          {
            path: 'raffles',
            loadChildren: () => import('./raffles/raffle.routes').then((m) => m.RAFFLE_ROUTES),
          },
          {
            path: 'finanzas',
            loadChildren: () => import('./finance/finance.routes').then((m) => m.FINANCE_ROUTES),
          },
          {
            path: 'automation',
            loadChildren: () =>
              import('./operations/operations.routes').then((m) => m.AUTOMATION_ROUTES),
          },
          {
            path: 'notificaciones',
            title: 'Correo y SMS · CRT',
            canActivate: [permissionGuard('delivery.read')],
            loadComponent: () => import('./operations/notifications').then((m) => m.Notifications),
          },
          {
            path: 'analytics',
            title: 'Analítica · CRT',
            canActivate: [permissionGuard('analytics.read')],
            loadComponent: () => import('./operations/analytics').then((m) => m.Analytics),
          },
          { path: '**', redirectTo: '' },
        ],
      },
    ],
  },
];
