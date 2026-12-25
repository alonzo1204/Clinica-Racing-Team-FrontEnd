import { Routes } from '@angular/router';
import { checkoutProviders, leaveCheckoutGuard } from './checkout/checkout.providers';

/** Titles and head tags of content pages are set by each page from its data. */
export const PUBLIC_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('@layouts/public-layout/public-layout').then((m) => m.PublicLayout),
    children: [
      { path: '', loadComponent: () => import('./home/home').then((m) => m.Home) },
      { path: 'nosotros', loadComponent: () => import('./about/about').then((m) => m.About) },
      {
        path: 'servicios',
        loadComponent: () => import('./services/services').then((m) => m.Services),
      },
      {
        path: 'servicios/:slug',
        loadComponent: () => import('./services/service-detail').then((m) => m.ServiceDetail),
      },
      {
        path: 'proyectos',
        loadComponent: () => import('./projects/projects').then((m) => m.Projects),
      },
      {
        path: 'proyectos/:slug',
        loadComponent: () => import('./projects/project-detail').then((m) => m.ProjectDetail),
      },
      {
        path: 'productos',
        loadComponent: () => import('./products/products').then((m) => m.Products),
      },
      {
        path: 'productos/:slug',
        loadComponent: () => import('./products/product-detail').then((m) => m.ProductDetail),
      },
      {
        path: 'motocicletas',
        loadComponent: () => import('./motorcycles/motorcycles').then((m) => m.Motorcycles),
      },
      {
        path: 'motocicletas/:slug',
        loadComponent: () =>
          import('./motorcycles/motorcycle-detail').then((m) => m.MotorcycleDetail),
      },
      {
        path: 'promociones',
        loadComponent: () => import('./promotions/promotions').then((m) => m.Promotions),
      },
      { path: 'sorteos', loadComponent: () => import('./raffles/raffles').then((m) => m.Raffles) },
      {
        path: 'sorteos/:slug',
        loadComponent: () => import('./raffles/raffle-detail').then((m) => m.RaffleDetail),
      },
      {
        path: 'sorteos/:slug/comprar',
        providers: checkoutProviders(),
        canDeactivate: [leaveCheckoutGuard],
        loadComponent: () => import('./checkout/checkout').then((m) => m.Checkout),
      },
      {
        path: 'seguimiento',
        providers: checkoutProviders(),
        loadComponent: () => import('./checkout/tracking').then((m) => m.Tracking),
      },
      { path: 'buscar', loadComponent: () => import('./search/search').then((m) => m.Search) },
      { path: 'galeria', loadComponent: () => import('./gallery/gallery').then((m) => m.Gallery) },
      { path: 'contacto', loadComponent: () => import('./contact/contact').then((m) => m.Contact) },
      { path: 'creditos', loadComponent: () => import('./credits').then((m) => m.Credits) },
      {
        path: '**',
        title: 'Página no encontrada · CRT',
        loadComponent: () => import('./not-found/not-found').then((m) => m.NotFound),
      },
    ],
  },
];
