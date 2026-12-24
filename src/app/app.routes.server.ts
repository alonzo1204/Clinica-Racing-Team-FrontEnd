import { RenderMode, ServerRoute } from '@angular/ssr';

/** Public pages show CMS content, so they are rendered on demand and never at build time. */
export const PUBLIC_PAGES = [
  '',
  'nosotros',
  'servicios',
  'servicios/:slug',
  'proyectos',
  'proyectos/:slug',
  'productos',
  'productos/:slug',
  'motocicletas',
  'motocicletas/:slug',
  'promociones',
  'sorteos',
  'sorteos/:slug',
  'buscar',
  'galeria',
  'contacto',
];

export const serverRoutes: ServerRoute[] = [
  // Personal data: never rendered on the server nor indexed.
  { path: 'sorteos/:slug/comprar', renderMode: RenderMode.Client },
  { path: 'seguimiento', renderMode: RenderMode.Client },
  ...PUBLIC_PAGES.map((path): ServerRoute => ({ path, renderMode: RenderMode.Server })),
  { path: 'account', renderMode: RenderMode.Client },
  { path: 'account/**', renderMode: RenderMode.Client },
  { path: 'admin', renderMode: RenderMode.Client },
  { path: 'admin/**', renderMode: RenderMode.Client },
  { path: '**', renderMode: RenderMode.Server, status: 404 },
];
