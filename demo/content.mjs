// Demo data: invented products, prices, people and raffles with real photographs, so the owner
// can see the site full. Served only by `npm run demo`; nothing here ships or reaches a database.
import { readFileSync } from 'node:fs';
import { URLSearchParams } from 'node:url';

const uuid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const day = 86_400_000;
const soon = (days) => new Date(Date.now() + days * day).toISOString();
const page = (items, pageSize = 100) => ({ page: 1, pageSize, items });

const files = [];
function media(name, alt, slot = 'primary', stage) {
  if (!files.includes(name)) files.push(name);
  const mediaId = uuid(900 + files.indexOf(name));
  return {
    mediaId,
    slot,
    alt,
    url: `/api/v1/public/media/${mediaId}/large`,
    ...(stage && { stage }),
  };
}
const gallery = (names, alt) =>
  names.map((name, i) => media(name, `${alt}, foto ${i + 1}`, i ? 'additional' : 'primary'));

const settings = {
  name: 'Clínica Racing Team',
  description: 'Taller, repuestos, motos y sorteos para quienes viven sobre dos ruedas.',
  logoId: null,
  faviconId: null,
  phones: ['+51900000000'],
  whatsapp: '+51900000000',
  whatsappMessage: 'Hola, escribo desde la web',
  email: 'demo@example.test',
  address: 'Dirección de ejemplo, Lima',
  location: null,
  hours: {
    mon: [{ open: '09:00', close: '19:00' }],
    tue: [{ open: '09:00', close: '19:00' }],
    wed: [{ open: '09:00', close: '19:00' }],
    thu: [{ open: '09:00', close: '19:00' }],
    fri: [{ open: '09:00', close: '19:00' }],
    sat: [{ open: '09:00', close: '14:00' }],
  },
  social: { instagram: 'https://instagram.example.test/demo' },
  seo: {},
  contact: null,
  footer: 'DEMOSTRACIÓN: productos, precios, contactos y sorteos son de ejemplo.',
};

const brand = { id: uuid(1), name: 'Demo Racing' };
const categories = ['Equipamiento', 'Frenos', 'Escape', 'Llantas', 'Transmisión'].map(
  (name, i) => ({
    id: uuid(10 + i),
    name,
  }),
);
const campaign = {
  id: uuid(20),
  name: 'Semana del piloto',
  description: 'Precios de ejemplo en equipamiento seleccionado.',
  startsAt: '2020-01-01T00:00:00Z',
  endsAt: soon(12),
};

// Every item is named after what its photograph shows, with a single picture of that object.
const catalogue = [
  ['casco-integral-pista', 'Casco integral gráfico azul', 0, '690.00', ['helmet'], '590.00'],
  ['guantes-racing-rojos', 'Guantes Dainese racing rojos', 0, '689.00', ['gloves'], '590.00'],
  ['chaqueta-cuero', 'Chaqueta de cuero cruzada negra', 0, '850.00', ['jacket']],
  ['botas-de-ruta', 'Botas Alpinestars negras', 0, '720.00', ['boots']],
  ['guantes-pista', 'Guantes de pista con protecciones', 0, '319.00', ['gloves-black']],
  ['disco-de-freno', 'Disco flotante con pinza Tokico', 1, '430.00', ['brake']],
  ['escape-deportivo', 'Silenciador Yoshimura', 2, '960.00', ['exhaust'], '840.00'],
  ['juego-de-llantas', 'Neumáticos deportivos', 3, '780.00', ['tires']],
  ['pinon-de-acero', 'Piñones de acero', 4, '75.00', ['sprocket']],
  ['bujia', 'Bujía Brisk L15Y', 4, '28.00', ['sparkplug']],
  ['velocimetro-clasico', 'Velocímetro cromado clásico', 4, '240.00', ['speedometer']],
  ['botas-pista', 'Botas deportivas negro y azul', 0, '610.00', ['boots-blue']],
];
const products = catalogue.map(([slug, name, category, price, photos, offer], i) => ({
  id: uuid(100 + i),
  slug,
  name,
  sku: `DEMO-${100 + i}`,
  summary: 'Producto de ejemplo para la demostración.',
  description: `${name}. Ficha de ejemplo: aquí va la descripción real del producto.`,
  brand,
  category: categories[category],
  priceMode: 'FIXED',
  price,
  effectivePrice: offer ?? price,
  saving: offer ? (Number(price) - Number(offer)).toFixed(2) : '0.00',
  promotion: offer ? campaign : null,
  currency: 'PEN',
  availability: i === 10 ? 'OUT_OF_STOCK' : 'AVAILABLE',
  featured: i < 4,
  images: gallery(photos, name),
  identifiers: [],
  attributes: {},
  fitment: 'UNIVERSAL',
  compatibilities: [],
  seo: {},
  url: null,
  whatsappUrl: null,
}));

const fleet = [
  ['deportiva-1000', 'BMW S 1000 RR', 'moto-s1000', 999, 2021, '52900.00'],
  ['deportiva-600', 'Yamaha YZF-R6', 'moto-r6', 599, 2019, '32900.00'],
  ['naked-italiana', 'Ducati Monster', 'moto-ducati', 1099, 2018, '39500.00'],
  ['roadster-roja', 'BMW R 1150 R', 'moto-bmw-r', 1150, 2016, '27900.00'],
  ['sport-amarilla', 'Honda CBR 600', 'moto-cbr', 599, 2015, '19900.00'],
  ['clasica-scrambler', 'Honda scrambler clásica', 'moto-classic', 450, 1972, '14500.00'],
];
const motorcycles = fleet.map(([slug, title, photo, cc, year, price], i) => ({
  id: uuid(200 + i),
  slug,
  title,
  code: `MOTO-${i + 1}`,
  brand,
  model: { id: uuid(30), name: 'Ejemplo', segment: 'NAKED', variant: null, generation: null },
  modelYear: year,
  manufactureYear: null,
  condition: 'USED',
  mileage: 4000 + i * 3500,
  details: {
    summary: 'Motocicleta de ejemplo para la demostración.',
    description: 'Ficha de ejemplo: aquí va el estado real, la historia y los extras de la moto.',
    features: ['Revisión de taller de ejemplo', 'Documentos al día (ejemplo)'],
  },
  specifications: { displacementCc: cc, gears: 6, abs: i < 4 },
  priceMode: 'FIXED',
  price,
  effectivePrice: price,
  saving: '0.00',
  promotion: null,
  currency: 'PEN',
  availability: 'AVAILABLE',
  featured: i < 3,
  images: gallery([photo], title),
  url: null,
  whatsappUrl: null,
}));

const services = [
  ['mantenimiento', 'Mantenimiento general', 'workshop-hands'],
  ['frenos', 'Revisión de frenos', 'brake-front'],
  ['motor', 'Diagnóstico de motor', 'engine-classic'],
  ['llantas', 'Cambio de llantas', 'wheel'],
].map(([slug, name, photo], i) => ({
  id: uuid(40 + i),
  slug,
  name,
  summary: 'Servicio de ejemplo para la demostración.',
  description: 'Aquí va la explicación real del servicio, qué incluye y cuánto demora.',
  benefits: ['Diagnóstico antes de trabajar', 'Presupuesto por adelantado'],
  priceMode: 'CONSULT',
  images: [media(photo, name)],
  whatsappUrl: null,
}));

const projects = [
  ['preparacion-pista', 'Preparación para pista', ['race-knee', 'race-track', 'race-side']],
  ['restauracion-clasica', 'Restauración de una clásica', ['moto-classic', 'engine-classic']],
  ['ruta-de-altura', 'Equipamiento para ruta', ['road-gravel', 'road-valley']],
  ['puesta-a-punto', 'Puesta a punto', ['workshop-repair', 'engine', 'exhaust']],
].map(([slug, title, photos], i) => ({
  id: uuid(50 + i),
  slug,
  title,
  description: 'Proyecto de ejemplo: aquí se cuenta lo que se hizo y el resultado.',
  images: photos.map((name, n) =>
    media(name, `${title}, foto ${n + 1}`, n ? 'additional' : 'cover', n ? 'BEFORE' : 'RESULT'),
  ),
}));

const about = {
  id: uuid(60),
  key: 'ABOUT_US',
  title: 'Vivimos sobre dos ruedas',
  description: 'Texto de ejemplo: aquí va la historia real del equipo.',
  items: [
    { title: 'Taller', text: 'Texto de ejemplo.' },
    { title: 'Comunidad', text: 'Texto de ejemplo.' },
  ],
  images: [media('workshop-repair', 'Trabajo de taller')],
  cta: null,
};

const raffles = () =>
  [
    ['sorteo-de-prueba', 'Gran sorteo: BMW S 1000 RR', 'OPEN', 'moto-s1000', '25.00', 5],
    ['sorteo-equipo-completo', 'Sorteo equipo completo de piloto', 'OPEN', 'helmet', '10.00', 9],
    [
      'sorteo-finalizado',
      'Sorteo Honda scrambler clásica',
      'COMPLETED',
      'moto-classic',
      '15.00',
      -20,
    ],
  ].map(([slug, name, state, photo, unitPrice, days], i) => ({
    id: uuid(301 + i),
    slug,
    name,
    state,
    effectiveState: state,
    eligible: state === 'OPEN',
    publishAt: soon(-30),
    opensAt: soon(-25),
    closesAt: soon(days),
    drawAt: soon(days + 1),
    timeZone: 'America/Lima',
    currentTermsId: null,
    code: `DEMO-${i + 1}`,
    summary: 'Sorteo de demostración: no se puede ganar nada.',
    description: 'Sorteo de ejemplo. Aquí se describen el premio y las condiciones reales.',
    featured: true,
    unitPrice,
    currency: 'PEN',
    capacity: 500,
    winnerMode: 'INTERNAL_DRAW',
    images: [media(photo, name)],
    seo: {},
    streamUrl: null,
  }));

function raffleData(path, query) {
  const serverTime = new Date().toISOString();
  if (path === '/public/raffles') {
    const state = query.get('state');
    const items = raffles().filter((r) => !state || r.effectiveState === state);
    return { serverTime, ...page(items) };
  }
  const [, slug, section] = path.match(/^\/public\/raffles\/([a-z0-9-]+)(?:\/(\w+))?$/) ?? [];
  const found = raffles().find((r) => r.slug === slug);
  if (!found) return undefined;
  if (!section) return { serverTime, ...found };
  if (section === 'prizes') {
    return page([
      {
        id: found.id,
        position: 1,
        name: found.name,
        description: 'Premio de ejemplo.',
        deliveryConditions: 'Condiciones de entrega de ejemplo.',
        referenceValue: null,
        currency: 'PEN',
        images: found.images,
      },
    ]);
  }
  if (section === 'terms') {
    return {
      id: found.id,
      version: 1,
      title: 'Bases de ejemplo',
      content: [{ heading: 'Aviso', body: 'Texto de ejemplo: no son bases legales.' }],
      contentHash: 'a'.repeat(64),
      publishedAt: serverTime,
    };
  }
  if (section === 'results') {
    return {
      items:
        found.effectiveState === 'COMPLETED'
          ? [{ prize: 1, ticket: '000123', drawnAt: serverTime }]
          : [],
    };
  }
  return undefined;
}

const card = (item, kind = 'product') => ({
  kind,
  id: item.id,
  slug: item.slug,
  title: item.name ?? item.title,
  code: item.sku ?? item.code,
  price: item.price,
  currency: item.currency,
  effectivePrice: item.effectivePrice,
  saving: item.saving,
  promotion: null,
  availability: item.availability,
  mediaId: item.images[0].mediaId,
});

function list(all, query) {
  const size = Number(query.get('pageSize') ?? 20);
  const number = Number(query.get('page') ?? 1);
  const q = query.get('q')?.toLowerCase();
  const wanted = query.get('availability');
  const found = all.filter(
    (item) =>
      (!q || (item.name ?? item.title).toLowerCase().includes(q)) &&
      (!wanted || item.availability === wanted),
  );
  return { page: number, pageSize: size, items: found.slice((number - 1) * size, number * size) };
}

/** Same contract as the test stub's `publicContent`. */
export function publicContent(res, path, send, query = new URLSearchParams()) {
  const file = path.match(/^\/public\/media\/([^/]+)\/(thumbnail|medium|large)$/);
  if (file) {
    const name = files[Number(file[1].slice(-12)) - 900];
    if (!name) return send(res, 404);
    res.writeHead(200, { 'Content-Type': 'image/webp' });
    const width = file[2] === 'large' ? 1280 : 640;
    return res.end(readFileSync(`public/assets/photos/${name}-${width}.webp`));
  }

  if (path.startsWith('/public/raffles')) {
    const found = raffleData(path, query);
    return found ? send(res, 200, found) : send(res, 404);
  }

  const details = [
    ['/public/products/', products, 'product'],
    ['/public/motorcycles/', motorcycles, 'motorcycle'],
    ['/public/services/', services, null],
    ['/public/gallery/', projects, null],
  ];
  for (const [prefix, all, kind] of details) {
    if (!path.startsWith(prefix)) continue;
    const [slug, related] = path.slice(prefix.length).split('/');
    const found = all.find((item) => item.slug === slug);
    if (!found) break;
    if (!related) return send(res, 200, found);
    const others = all.filter((item) => item !== found).slice(0, 4);
    return send(res, 200, { items: others.map((item) => card(item, kind)) });
  }

  const hits = [
    ...products.map((p) => card(p)),
    ...motorcycles.map((m) => card(m, 'motorcycle')),
  ].filter(
    (hit) => !query.get('q') || hit.title.toLowerCase().includes(query.get('q').toLowerCase()),
  );
  const data = {
    '/public/settings': settings,
    '/public/home': {
      settings,
      banners: [],
      services,
      gallery: projects.slice(0, 3),
      sections: [],
      featured: [
        ...products.slice(0, 4).map((p) => card(p)),
        ...motorcycles.slice(0, 3).map((m) => card(m, 'motorcycle')),
      ],
    },
    '/public/products': list(products, query),
    '/public/products/brands': page([brand]),
    '/public/products/categories': page(categories.map((c) => ({ ...c, attributes: [] }))),
    '/public/motorcycles': list(motorcycles, query),
    '/public/motorcycles/brands': page([brand]),
    '/public/motorcycles/models': page([{ id: uuid(30), brandId: brand.id, name: 'Ejemplo' }]),
    '/public/motorcycles/segments': page([{ segment: 'NAKED' }]),
    '/public/banners': page([]),
    '/public/services': page(services),
    '/public/gallery': page(projects),
    '/public/cms/ABOUT_US': about,
    '/public/promotions': page([
      { ...campaign, discountType: 'PERCENTAGE', value: '15.00', currency: null },
    ]),
    '/public/search': page(hits.slice(0, 20), 20),
  }[path];
  return data ? send(res, 200, data) : send(res, 404);
}
