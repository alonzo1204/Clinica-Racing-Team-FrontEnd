// Fictitious CMS fixtures. They exist only inside the test stub and never ship.
import { readFileSync } from 'node:fs';
import { URLSearchParams } from 'node:url';

const id = (n) => `00000000-0000-4000-8000-00000000000${n}`;
const media = (n, slot, alt, stage) => ({
  mediaId: id(n),
  slot,
  alt,
  url: `/api/v1/public/media/${id(n)}/large`,
  ...(stage && { stage }),
});

const settings = {
  name: 'Taller de Prueba',
  description: 'Contenido ficticio para pruebas.',
  logoId: null,
  faviconId: null,
  phones: ['+51900000001'],
  whatsapp: '+51900000000',
  whatsappMessage: 'Hola, escribo desde la web',
  email: 'taller@example.test',
  address: 'Calle de Prueba 123',
  location: null,
  hours: { mon: [{ open: '09:00', close: '18:00' }] },
  social: { instagram: 'https://instagram.example.test/crt' },
  seo: {},
  contact: null,
  footer: null,
};
const service = {
  id: id(1),
  slug: 'servicio-de-prueba',
  name: 'Servicio de prueba',
  summary: 'Resumen ficticio.',
  description: 'Descripción ficticia del servicio.',
  benefits: ['Punto de prueba'],
  priceMode: 'CONSULT',
  images: [media(1, 'primary', 'Foto del servicio'), media(9, 'additional', 'Foto perdida')],
  whatsappUrl: null,
};
const project = {
  id: id(2),
  slug: 'proyecto-de-prueba',
  title: 'Proyecto de prueba',
  description: 'Descripción ficticia del proyecto.',
  images: [media(2, 'cover', 'Portada', 'RESULT'), media(3, 'additional', 'Detalle', 'BEFORE')],
};
const about = {
  id: id(4),
  key: 'ABOUT_US',
  title: 'Quiénes somos (prueba)',
  description: 'Historia ficticia.',
  items: [{ title: 'Misión de prueba', text: 'Texto ficticio.' }],
  images: [],
  cta: null,
};

const picture = readFileSync('public/assets/branding/logo-crt-320.webp');
const page = (items) => ({ page: 1, pageSize: 100, items });

const brand = { id: id(5), name: 'Marca de prueba' };
const category = { id: id(6), name: 'Categoría de prueba' };
const product = (n, changes = {}) => ({
  id: `00000000-0000-4000-8000-${String(100 + n).padStart(12, '0')}`,
  slug: n === 1 ? 'producto-de-prueba' : `producto-de-prueba-${n}`,
  name: n === 1 ? 'Producto de prueba' : `Producto de prueba ${n}`,
  sku: `TEST-${n}`,
  summary: 'Resumen ficticio.',
  description: 'Descripción ficticia del producto.',
  brand,
  category,
  priceMode: 'FIXED',
  price: '100.00',
  effectivePrice: '100.00',
  saving: '0.00',
  promotion: null,
  currency: 'PEN',
  availability: 'AVAILABLE',
  featured: false,
  images: [media(1, 'primary', 'Foto frontal'), media(2, 'additional', 'Foto lateral')],
  identifiers: [{ type: 'MPN', code: 'FICTICIO-1' }],
  attributes: { material: 'Material de prueba' },
  fitment: 'SPECIFIC',
  compatibilities: [
    {
      manufacturerId: id(5),
      manufacturerName: 'Fabricante de prueba',
      model: 'Modelo X',
      yearFrom: 2020,
      yearTo: 2022,
    },
  ],
  seo: {},
  url: null,
  whatsappUrl: null,
  ...changes,
});
const campaign = {
  id: id(8),
  name: 'Campaña de prueba',
  description: 'Descripción ficticia de la campaña.',
  startsAt: '2020-01-01T00:00:00Z',
  endsAt: '2099-01-01T00:00:00Z',
};
const products = [
  product(1),
  product(2, {
    availability: 'OUT_OF_STOCK',
    priceMode: 'CONSULT',
    price: null,
    effectivePrice: null,
    images: [media(9, 'primary', 'Foto perdida')],
  }),
  product(3, { effectivePrice: '80.00', saving: '20.00', promotion: campaign }),
  ...Array.from({ length: 11 }, (_, i) => product(i + 4)),
];
const definition = {
  key: 'material',
  name: 'Material',
  unit: null,
  type: 'TEXT',
  options: [],
  filterable: true,
};
const card = (item) => ({
  kind: 'product',
  id: item.id,
  slug: item.slug,
  title: item.name,
  code: item.sku,
  price: item.price,
  currency: item.currency,
  effectivePrice: item.effectivePrice,
  saving: item.saving,
  promotion: null,
  availability: item.availability,
  mediaId: item.images[0].mediaId,
});

/** The few filters the browser tests exercise. */
function productList(query) {
  const size = Number(query.get('pageSize') ?? 20);
  const start = (Number(query.get('page') ?? 1) - 1) * size;
  const wanted = query.get('availability');
  const q = query.get('q')?.toLowerCase();
  const found = products.filter(
    (item) =>
      (!wanted || item.availability === wanted) && (!q || item.name.toLowerCase().includes(q)),
  );
  return { page: 1, pageSize: size, items: found.slice(start, start + size) };
}

const hit = (kind, item, changes = {}) => ({
  ...card(item),
  kind,
  title: item.name ?? item.title,
  ...changes,
});
const search = () => [
  hit('product', products[0]),
  hit('motorcycle', motorcycles[0]),
  hit(
    'service',
    { ...products[0], id: id(1), slug: service.slug, name: service.name },
    {
      code: null,
      price: null,
      effectivePrice: null,
      mediaId: null,
    },
  ),
];

const day = 86_400_000;
const raffle = (n, slug, name, state, changes = {}) => ({
  id: `00000000-0000-4000-8000-${String(300 + n).padStart(12, '0')}`,
  slug,
  name,
  state,
  effectiveState: state,
  eligible: state === 'OPEN',
  publishAt: new Date(Date.now() - 10 * day).toISOString(),
  opensAt: new Date(Date.now() - 5 * day).toISOString(),
  closesAt: new Date(Date.now() + 5 * day).toISOString(),
  drawAt: new Date(Date.now() + 6 * day).toISOString(),
  timeZone: 'America/Lima',
  currentTermsId: null,
  code: `SORTEO-${n}`,
  summary: 'Resumen ficticio del sorteo.',
  description: 'Descripción ficticia del sorteo.',
  featured: n === 1,
  unitPrice: '10.00',
  currency: 'PEN',
  capacity: 500,
  winnerMode: 'INTERNAL_DRAW',
  images: [media(1, 'primary', 'Premio de prueba')],
  seo: {},
  streamUrl: null,
  ...changes,
});
const raffles = () => [
  raffle(1, 'sorteo-de-prueba', 'Sorteo de prueba', 'OPEN'),
  raffle(2, 'sorteo-finalizado', 'Sorteo finalizado', 'COMPLETED', {
    winnerMode: 'EXTERNAL_RESULT',
  }),
];

function raffleData(path, query) {
  const now = new Date().toISOString();
  if (path === '/public/raffles') {
    const items = raffles()
      .filter((item) => !query.get('state') || item.effectiveState === query.get('state'))
      .filter((item) => query.get('featured') !== 'true' || item.featured);
    return { serverTime: now, ...page(items) };
  }
  const [, slug, section] = path.match(/^\/public\/raffles\/([a-z0-9-]+)(?:\/(\w+))?$/) ?? [];
  const found = raffles().find((item) => item.slug === slug);
  if (!found) return undefined;
  if (!section) return { serverTime: now, ...found };
  if (section === 'prizes') {
    return page([
      {
        id: found.id,
        position: 1,
        name: 'Moto de premio ficticia',
        description: 'Premio ficticio.',
        deliveryConditions: 'Recojo en el taller de prueba.',
        referenceValue: '1000.00',
        currency: 'PEN',
        images: [],
      },
    ]);
  }
  if (section === 'terms') {
    return {
      id: found.id,
      version: 2,
      title: 'Bases de prueba',
      content: [{ heading: 'Participación', body: 'Texto legal ficticio.' }],
      contentHash: 'a'.repeat(64),
      publishedAt: now,
    };
  }
  if (section === 'results') {
    return {
      items:
        found.effectiveState === 'COMPLETED'
          ? [{ prize: 1, ticket: '000123', drawnAt: now, participant: 'NO-DEBE-VERSE' }]
          : [],
    };
  }
  return undefined;
}

/** Returns `false` when the path is not a public read. */
export function publicContent(res, path, send, query = new URLSearchParams()) {
  const file = path.match(/^\/public\/media\/([^/]+)\/(thumbnail|medium|large)$/);
  if (file) {
    // Media 9 is published but its file is missing.
    if (file[1] === id(9)) return send(res, 404);
    res.writeHead(200, { 'Content-Type': 'image/webp' });
    return res.end(picture);
  }
  const raffle = path.startsWith('/public/raffles') ? raffleData(path, query) : undefined;
  if (raffle) return send(res, 200, raffle);
  const data = {
    '/public/settings': settings,
    '/public/home': {
      settings,
      banners: [],
      services: [service],
      gallery: [project],
      sections: [],
      featured: [card(products[0]), motorcycleCard(motorcycles[0])],
    },
    '/public/products': productList(query),
    '/public/products/brands': page([brand]),
    '/public/products/categories': page([{ ...category, attributes: [definition] }]),
    '/public/products/producto-de-prueba': products[0],
    '/public/products/producto-de-prueba/related': { items: [card(products[1])] },
    '/public/products/producto-de-prueba-2': products[1],
    '/public/products/producto-de-prueba-2/related': { items: [] },
    '/public/banners': page([]),
    '/public/motorcycles': motorcycleList(query),
    '/public/motorcycles/brands': page([brand]),
    '/public/motorcycles/models': page([{ id: id(7), brandId: brand.id, name: 'Modelo X' }]),
    '/public/motorcycles/segments': page([{ segment: 'NAKED' }]),
    '/public/motorcycles/moto-de-prueba': motorcycles[0],
    '/public/motorcycles/moto-de-prueba/related': { items: [motorcycleCard(motorcycles[1])] },
    '/public/motorcycles/moto-de-prueba-2': motorcycles[1],
    '/public/motorcycles/moto-de-prueba-2/related': { items: [] },
    '/public/services': page([service]),
    '/public/services/servicio-de-prueba': service,
    '/public/gallery': page([project]),
    '/public/gallery/proyecto-de-prueba': project,
    '/public/cms/ABOUT_US': about,
    '/public/promotions': page([
      { ...campaign, discountType: 'PERCENTAGE', value: '20.00', currency: null },
    ]),
    '/public/products/producto-de-prueba-3': products[2],
    '/public/products/producto-de-prueba-3/related': { items: [] },
    '/public/search': page(search()),
  }[path];
  return data ? send(res, 200, data) : send(res, 404);
}

const motorcycle = (n, changes = {}) => ({
  id: `00000000-0000-4000-8000-${String(200 + n).padStart(12, '0')}`,
  slug: n === 1 ? 'moto-de-prueba' : `moto-de-prueba-${n}`,
  title: n === 1 ? 'Moto de prueba' : `Moto de prueba ${n}`,
  code: `MOTO-${n}`,
  brand,
  model: { id: id(7), name: 'Modelo X', segment: 'NAKED', variant: null, generation: null },
  modelYear: 2022,
  manufactureYear: null,
  condition: 'USED',
  mileage: 12500,
  details: {
    summary: 'Resumen ficticio.',
    description: 'Descripción ficticia de la motocicleta.',
    features: ['Equipo de prueba'],
  },
  specifications: { displacementCc: 649, gears: 6, frontBrakes: 'Disco de prueba', abs: true },
  priceMode: 'FIXED',
  price: '30000.00',
  effectivePrice: '30000.00',
  saving: '0.00',
  promotion: null,
  currency: 'PEN',
  availability: 'AVAILABLE',
  featured: false,
  images: [media(1, 'primary', 'Foto frontal'), media(2, 'additional', 'Foto lateral')],
  url: null,
  whatsappUrl: null,
  ...changes,
});
export const motorcycles = [
  motorcycle(1),
  motorcycle(2, {
    condition: 'NEW',
    mileage: null,
    availability: 'SOLD',
    priceMode: 'CONSULT',
    price: null,
    effectivePrice: null,
    images: [media(9, 'primary', 'Foto perdida')],
  }),
  ...Array.from({ length: 12 }, (_, i) => motorcycle(i + 3)),
];
const motorcycleCard = (item) => ({
  ...card(item),
  kind: 'motorcycle',
  title: item.title,
  code: item.code,
});
function motorcycleList(query) {
  const size = Number(query.get('pageSize') ?? 20);
  const start = (Number(query.get('page') ?? 1) - 1) * size;
  const condition = query.get('condition');
  const found = motorcycles.filter((item) => !condition || item.condition === condition);
  return { page: 1, pageSize: size, items: found.slice(start, start + size) };
}
