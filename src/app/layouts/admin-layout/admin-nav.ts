export interface AdminLink {
  path: string;
  label: string;
  /** Any of these shows the link. */
  read: readonly string[];
}

export const ADMIN_NAV: readonly { group: string; links: readonly AdminLink[] }[] = [
  {
    group: 'Sitio web',
    links: [
      {
        path: '/admin/configuracion',
        label: 'Configuración',
        read: ['business.settings.read'],
      },
      { path: '/admin/contenido/secciones', label: 'Secciones', read: ['cms.read'] },
      { path: '/admin/contenido/banners', label: 'Banners', read: ['banner.read'] },
      { path: '/admin/contenido/servicios', label: 'Servicios', read: ['service.read'] },
      { path: '/admin/contenido/galeria', label: 'Galería', read: ['gallery.read'] },
      { path: '/admin/multimedia', label: 'Multimedia', read: ['media.read'] },
    ],
  },
  {
    group: 'Catálogo',
    links: [
      {
        path: '/admin/catalogo/productos',
        label: 'Productos',
        read: ['catalog.read', 'catalog.manage'],
      },
      {
        path: '/admin/catalogo/marcas',
        label: 'Marcas',
        read: ['catalog.read', 'catalog.manage'],
      },
      {
        path: '/admin/catalogo/categorias',
        label: 'Categorías',
        read: ['catalog.read', 'catalog.manage'],
      },
      {
        path: '/admin/catalogo/atributos',
        label: 'Atributos',
        read: ['catalog.read', 'catalog.manage'],
      },
    ],
  },
  {
    group: 'Motocicletas',
    links: [
      { path: '/admin/motocicletas/publicaciones', label: 'En venta', read: ['motorcycle.read'] },
      { path: '/admin/motocicletas/modelos', label: 'Modelos', read: ['motorcycle.read'] },
    ],
  },
  {
    group: 'Sorteos',
    links: [{ path: '/admin/raffles', label: 'Sorteos', read: ['event.read'] }],
  },
  {
    group: 'Finanzas',
    links: [
      {
        path: '/admin/finanzas',
        label: 'Finanzas',
        read: ['finance.read', 'purchase.read', 'payment.method.read'],
      },
    ],
  },
  {
    group: 'Operación',
    links: [
      { path: '/admin/automation', label: 'Automatización', read: ['automation.read'] },
      { path: '/admin/automation/monitoreo', label: 'Monitoreo', read: ['automation.read'] },
      { path: '/admin/notificaciones', label: 'Correo y SMS', read: ['delivery.read'] },
      { path: '/admin/analytics', label: 'Analítica', read: ['analytics.read'] },
    ],
  },
  {
    group: 'Comercial',
    links: [{ path: '/admin/promociones', label: 'Promociones', read: ['promotion.read'] }],
  },
];
