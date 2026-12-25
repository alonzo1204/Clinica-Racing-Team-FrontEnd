// Fills the deployed site with sample data through the admin API, from a real browser page on the
// site itself. Safe to run again: anything already there (matched by name, code or key) is kept.
// Publishing needs a primary photograph, so catalogue, workshop and raffle entries stay as drafts.
//
//   CRT_SEED_EMAIL=... CRT_SEED_PASSWORD=... node scripts/production-seed/seed.mjs
/* global fetch -- page.evaluate runs in the browser */
import { chromium } from '@playwright/test';

const site =
  process.env.CRT_SEED_SITE ?? 'https://crt-web--clinica-racing-team.us-central1.hosted.app';
const { CRT_SEED_EMAIL: email, CRT_SEED_PASSWORD: password } = process.env;
if (!email || !password) throw new Error('Define CRT_SEED_EMAIL y CRT_SEED_PASSWORD.');

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(`${site}/admin/login`);

let token = '';
let issuedAt = 0;
const failures = [];
const counts = {};

async function request(method, path, body) {
  return page.evaluate(
    async ({ method, path, body, token }) => {
      const response = await fetch(`/api/v1/admin${path}`, {
        method,
        credentials: 'same-origin',
        headers: {
          'X-CRT-CSRF': '1',
          ...(body && { 'Content-Type': 'application/json' }),
          ...(token && { Authorization: `Bearer ${token}` }),
        },
        body: body && JSON.stringify(body),
      });
      const json = await response.json().catch(() => null);
      return { status: response.status, data: json?.data, code: json?.error?.code };
    },
    { method, path, body, token },
  );
}

/** The backend allows a fixed number of requests per window: wait for the next one, never lift it. */
async function patient(method, path, body) {
  for (let attempt = 0; ; attempt++) {
    const answer = await request(method, path, body);
    if (answer.status !== 429 || attempt === 12) return answer;
    console.log('Límite de peticiones: espero dos minutos.');
    await page.waitForTimeout(120_000);
    if (path !== '/auth/login' && path !== '/auth/refresh') await renew();
  }
}

async function session(path, body) {
  const answer = await patient('POST', path, body);
  if (!answer.data?.accessToken) throw new Error(`Sesión rechazada (${answer.status}).`);
  token = answer.data.accessToken;
  issuedAt = Date.now();
}

async function renew() {
  if (Date.now() - issuedAt > 200_000) await session('/auth/refresh');
}

async function api(method, path, body) {
  await renew();
  const answer = await patient(method, path, body);
  if (answer.status >= 400) {
    failures.push(`${method} ${path} -> ${answer.status} ${answer.code ?? ''}`);
    return null;
  }
  return answer.data;
}

const nameOf = (x) =>
  x.key ?? x.code ?? x.sku ?? x.content?.name ?? x.content?.title ?? x.name ?? x.title ?? x.term;

async function existing(path) {
  const data = await api('GET', `${path}${path.includes('?') ? '&' : '?'}pageSize=50`);
  return new Map((data?.items ?? []).map((x) => [nameOf(x), x]));
}

/** Creates the rows that are missing and answers every row by its name. */
async function ensure(path, rows, key = nameOf) {
  const found = await existing(path);
  for (const row of rows) {
    if (found.has(key(row))) continue;
    const created = await api('POST', path, row);
    if (!created) continue;
    found.set(key(row), created);
    counts[path] = (counts[path] ?? 0) + 1;
  }
  return found;
}

const day = 86_400_000;
const from = (days) => new Date(Date.now() + days * day).toISOString();

async function settings() {
  const current = await api('GET', '/settings');
  if (!current) return;
  const open = [{ open: '09:00', close: '19:00' }];
  const wanted = {
    name: 'Clínica Racing Team',
    description: 'Taller, repuestos, motocicletas y sorteos para quienes viven sobre dos ruedas.',
    email: 'contacto@example.test',
    address: 'Lima, Perú (dirección por confirmar)',
    phones: ['+51900000000'],
    whatsapp: '+51900000000',
    whatsappMessage: 'Hola, escribo desde la web',
    contact: 'Datos de contacto de muestra, por confirmar.',
    footer: 'Sitio en preparación: productos, precios, contactos y sorteos son de muestra.',
    hours: {
      mon: open,
      tue: open,
      wed: open,
      thu: open,
      fri: open,
      sat: [{ open: '09:00', close: '14:00' }],
    },
  };
  const current_ = current.settings ?? current;
  const empty = (v) =>
    v == null ||
    (Array.isArray(v) && !v.length) ||
    (typeof v === 'object' && !Object.keys(v).length);
  for (const [field, value] of Object.entries(wanted)) {
    if (!empty(current_[field])) continue;
    const version = (await api('GET', '/settings'))?.version;
    if (await api('PATCH', '/settings', { version, [field]: value })) {
      counts['/settings'] = (counts['/settings'] ?? 0) + 1;
    }
  }
}

async function catalogue() {
  const brands = await ensure('/products/brands', [
    ...['Kawasaki', 'Yamaha', 'Honda', 'Suzuki', 'BMW', 'Ducati', 'KTM', 'Triumph', 'Benelli'].map(
      (name) => ({
        name,
        classification: name === 'Honda' || name === 'BMW' ? 'BOTH' : 'MOTORCYCLE',
      }),
    ),
    ...['Dainese', 'Alpinestars', 'Yoshimura', 'Brisk', 'Tokico', 'Racing Team'].map((name) => ({
      name,
      classification: 'PRODUCT',
    })),
  ]);
  const categories = await ensure(
    '/products/categories',
    ['Equipamiento', 'Frenos', 'Escape', 'Llantas', 'Transmisión'].map((name, order) => ({
      name,
      order,
    })),
  );
  const gear = categories.get('Equipamiento')?.id;
  if (gear) {
    await ensure(`/products/attributes?categoryId=${gear}`.replace(/\?.*/, ''), [
      {
        name: 'Talla',
        categoryId: gear,
        key: 'talla',
        type: 'SELECT',
        options: ['S', 'M', 'L', 'XL'],
      },
    ]);
  }

  const rows = [
    ['Casco integral gráfico azul', 'Racing Team', 'Equipamiento', '690.00'],
    ['Guantes Dainese racing rojos', 'Dainese', 'Equipamiento', '689.00'],
    ['Chaqueta de cuero cruzada negra', 'Racing Team', 'Equipamiento', '850.00'],
    ['Botas Alpinestars negras', 'Alpinestars', 'Equipamiento', '720.00'],
    ['Guantes de pista con protecciones', 'Racing Team', 'Equipamiento', '319.00'],
    ['Disco flotante con pinza Tokico', 'Tokico', 'Frenos', '430.00'],
    ['Silenciador Yoshimura', 'Yoshimura', 'Escape', '960.00'],
    ['Neumáticos deportivos', 'Racing Team', 'Llantas', '780.00'],
    ['Piñones de acero', 'Racing Team', 'Transmisión', '75.00'],
    ['Bujía Brisk L15Y', 'Brisk', 'Transmisión', '28.00'],
    ['Velocímetro cromado clásico', 'Racing Team', 'Transmisión', '240.00'],
    ['Botas deportivas negro y azul', 'Racing Team', 'Equipamiento', '610.00'],
  ];
  await ensure(
    '/products',
    rows.map(([name, brand, category, price], i) => ({
      name,
      sku: `CRT-${101 + i}`,
      brandId: brands.get(brand)?.id,
      categoryId: categories.get(category)?.id,
      summary: `${name}. Ficha de muestra, precio referencial.`,
      description: `${name}. Ficha de muestra: confirma medidas, compatibilidad y stock con el taller.`,
      currency: 'PEN',
      priceMode: 'FIXED',
      price,
      availability: i === 10 ? 'OUT_OF_STOCK' : 'AVAILABLE',
      featured: i < 4,
      fitment: 'UNIVERSAL',
    })),
  );
  return brands;
}

async function motorcycles(brands) {
  const rows = [
    ['Kawasaki', 'Ninja ZX-6R', 'SUPERSPORT', 636, '48900.00'],
    ['Kawasaki', 'Z900', 'NAKED', 948, '41900.00'],
    ['Kawasaki', 'Ninja 650', 'SPORT', 649, '33900.00'],
    ['Kawasaki', 'Versys 650', 'ADVENTURE', 649, '34900.00'],
    ['Yamaha', 'MT-03', 'NAKED', 321, '23900.00'],
    ['Yamaha', 'MT-09', 'NAKED', 890, '42900.00'],
    ['Yamaha', 'YZF-R3', 'SPORT', 321, '25900.00'],
    ['Yamaha', 'YZF-R7', 'SPORT', 689, '39900.00'],
    ['Yamaha', 'Ténéré 700', 'ADVENTURE', 689, '45900.00'],
    ['Honda', 'NX500', 'ADVENTURE', 471, '29900.00'],
    ['Honda', 'CB650R', 'NAKED', 649, '36900.00'],
    ['Honda', 'CBR650R', 'SPORT', 649, '38900.00'],
    ['Honda', 'CRF1100L Africa Twin', 'ADVENTURE', 1084, '62900.00'],
    ['Honda', 'CBR1000RR-R Fireblade SP', 'SUPERSPORT', 999, '109900.00'],
    ['Suzuki', 'GSX-8S', 'NAKED', 776, '35900.00'],
    ['Suzuki', 'V-Strom 800DE', 'ADVENTURE', 776, '44900.00'],
    ['Suzuki', 'V-Strom 650XT', 'ADVENTURE', 645, '35900.00'],
    ['Suzuki', 'Hayabusa', 'SPORT_TOURING', 1340, '74900.00'],
    ['Suzuki', 'Gixxer SF 250', 'SPORT', 249, '15900.00'],
    ['BMW', 'R 1300 GS', 'ADVENTURE', 1300, '99900.00'],
    ['BMW', 'F 900 R', 'NAKED', 895, '42900.00'],
    ['BMW', 'G 310 R', 'NAKED', 313, '21900.00'],
    ['Ducati', 'Multistrada V4', 'TOURING', 1158, '104900.00'],
    ['Ducati', 'Streetfighter V4', 'NAKED', 1103, '99900.00'],
    ['KTM', '390 Duke', 'NAKED', 399, '24900.00'],
    ['Triumph', 'Trident 660', 'NAKED', 660, '35900.00'],
    ['Triumph', 'Speed 400', 'CLASSIC', 398, '23900.00'],
    ['Benelli', 'TRK 502X', 'ADVENTURE', 500, '27900.00'],
    ['Honda', 'Rebel 500', 'CRUISER', 471, '28900.00'],
    ['Kawasaki', 'Ninja 500', 'SPORT', 451, '28900.00'],
    ['BMW', 'S 1000 RR', 'SUPERSPORT', 999, '52900.00'],
  ];
  const models = await ensure(
    '/motorcycles/models',
    rows.map(([brand, name, segment, cc]) => ({
      brandId: brands.get(brand)?.id,
      name,
      segment,
      yearFrom: 2019,
      yearTo: 2026,
      specifications: { displacementCc: cc },
    })),
  );
  const listed = await existing('/motorcycles');
  const taken = new Set([...listed.values()].map((x) => x.model?.id ?? x.modelId));
  await ensure(
    '/motorcycles',
    rows.flatMap(([brand, name, , , price], i) => {
      const used = i % 3 === 0;
      const model = models.get(name);
      if (!model || taken.has(model.id)) return [];
      // The listed year has to fall inside the years the model was made.
      const year = Math.min(Math.max(2020 + (i % 6), model.yearFrom), model.yearTo);
      return {
        modelId: model.id,
        title: `${brand} ${name}`,
        code: `MOTO-${String(i + 1).padStart(2, '0')}`,
        modelYear: year,
        condition: used ? 'USED' : 'NEW',
        mileage: used ? 3500 + i * 640 : 0,
        details: {
          summary: `${brand} ${name}. Ficha de muestra.`,
          description:
            'Ficha de muestra: el estado, los extras y el precio se confirman en el taller.',
          features: ['Revisión de taller', 'Prueba de manejo a coordinar'],
        },
        priceMode: 'FIXED',
        price,
        currency: 'PEN',
        availability: 'AVAILABLE',
        featured: i < 4,
      };
    }),
  );
}

async function workshop() {
  await ensure(
    '/services',
    [
      ['Mantenimiento preventivo', 'Cambio de aceite, filtros y revisión general.'],
      ['Servicio de frenos', 'Pastillas, discos y líquido de frenos.'],
      ['Kit de arrastre', 'Cambio y ajuste de cadena y piñones.'],
      ['Diagnóstico eléctrico', 'Batería, sistema de carga e instrumentos.'],
      ['Cambio de neumáticos', 'Desmontaje, montaje y balanceo.'],
      ['Puesta a punto de pista', 'Suspensión, frenos y ajustes para rodar en circuito.'],
    ].map(([name, summary], order) => ({
      content: {
        name,
        summary,
        description: `${summary} Se cotiza tras revisar la moto.`,
        priceMode: 'CONSULT',
      },
      order,
      featured: order < 3,
    })),
  );
  await ensure(
    '/gallery',
    [
      'Preparación para pista',
      'Restauración de una clásica',
      'Equipamiento para ruta',
      'Puesta a punto',
    ].map((title, order) => ({
      content: { title, description: 'Proyecto de muestra del taller.' },
      order,
    })),
  );
  await ensure(
    '/banners',
    [
      ['HOME_HERO', 'Tu moto, en buenas manos', '/servicios'],
      ['HOME_SECONDARY', 'Sorteos del equipo', '/sorteos'],
      ['SERVICES', 'Taller especializado', '/servicios'],
      ['PRODUCTS', 'Equípate para rodar', '/productos'],
      ['MOTORCYCLES', 'Motos para cada camino', '/motocicletas'],
      ['RAFFLES', 'Participa y gana', '/sorteos'],
    ].map(([placement, title, target]) => ({
      placement,
      content: { title, cta: { type: 'INTERNAL', label: 'Ver más', target } },
    })),
  );

  const sections = [
    [
      'HOME_INTRO',
      'Vivimos sobre dos ruedas',
      'Taller, repuestos, motocicletas y sorteos en un solo lugar.',
    ],
    [
      'ABOUT_US',
      'Quiénes somos',
      'Un equipo de taller para quienes usan su moto en ciudad, ruta y pista.',
    ],
    ['WHY_CHOOSE_US', 'Por qué elegirnos', 'Revisamos antes de tocar y explicamos cada trabajo.'],
    ['WORKSHOP_INTRO', 'Nuestro taller', 'Mantenimiento, frenos, electricidad y neumáticos.'],
    ['CONTACT_INTRO', 'Conversemos', 'Cuéntanos qué moto tienes y qué necesita.'],
    ['FAQ', 'Preguntas frecuentes', 'Lo que más nos preguntan.'],
  ];
  const cms = await ensure(
    '/cms',
    sections.map(([key, title, description]) => ({
      key,
      content: {
        title,
        description,
        ...(key === 'FAQ' && {
          items: [
            {
              title: '¿Cómo pago mis tickets?',
              text: 'Haces el pago y subes la captura. Un administrador la verifica y la aprueba.',
            },
            { title: '¿Cuándo recibo mis tickets?', text: 'Cuando el pago queda aprobado.' },
            {
              title: '¿Necesito cita para el taller?',
              text: 'Conviene coordinarla antes para reservar el espacio.',
            },
          ],
        }),
      },
    })),
  );
  for (const [key] of sections) {
    const entry = cms.get(key);
    if (entry?.status === 'DRAFT')
      await api('POST', `/cms/${entry.id}/publish`, { version: entry.version });
  }
}

async function commerce() {
  const category = (await existing('/products/categories')).get('Equipamiento');
  if (category) {
    await ensure('/promotions', [
      {
        name: 'Semana del piloto',
        description: 'Promoción de muestra en equipamiento.',
        discountType: 'PERCENTAGE',
        value: '10.00',
        startsAt: from(0),
        endsAt: from(45),
        categoryId: category.id,
      },
    ]);
  }
  await ensure('/search/synonyms', [
    { term: 'llantas', replacement: 'neumaticos' },
    { term: 'casaca', replacement: 'chaqueta' },
  ]);
}

async function raffles() {
  const method = (
    await ensure('/payment-methods', [
      {
        name: 'Yape (muestra, no pagar)',
        type: 'YAPE',
        currency: 'PEN',
        holder: 'CUENTA DE MUESTRA - NO PAGAR',
        destination: 'NO PAGAR - 900000000',
        instructions:
          'Dato de muestra: no envíes dinero. Sube la captura para que el administrador la revise.',
      },
    ])
  ).get('Yape (muestra, no pagar)');

  // A new method starts disabled, and a raffle only accepts enabled ones.
  if (method && !method.active) {
    await api('POST', `/payment-methods/${method.id}/enable`, { version: method.version });
  }

  const events = await ensure(
    '/raffles',
    [
      ['SORTEO-01', 'Gran sorteo BMW S 1000 RR', '25.00', 30],
      ['SORTEO-02', 'Sorteo equipo completo de piloto', '10.00', 45],
      ['SORTEO-03', 'Sorteo mantenimiento anual', '8.00', 60],
    ].map(([code, name, unitPrice, days]) => ({
      code,
      name,
      summary: 'Sorteo de muestra: no está en venta.',
      description:
        'Sorteo de muestra para preparar el sitio. No se venden tickets ni se entregan premios.',
      unitPrice,
      currency: 'PEN',
      capacity: 500,
      publishAt: from(0),
      opensAt: from(0.01),
      closesAt: from(days),
      drawAt: from(days + 1),
      timeZone: 'America/Lima',
      ticketMode: 'INCREMENTAL_POOL',
      numberFrom: 0,
      numberTo: 999,
      blockSize: 100,
      refillThreshold: 20,
      winnerMode: 'INTERNAL_DRAW',
    })),
  );

  for (const [code, prize] of [
    ['SORTEO-01', 'BMW S 1000 RR'],
    ['SORTEO-02', 'Casco, chaqueta, guantes y botas'],
    ['SORTEO-03', 'Un año de mantenimiento preventivo'],
  ]) {
    const event = events.get(code);
    if (!event) continue;
    const path = `/raffles/${event.id}`;
    const version = async () => (await api('GET', path))?.version;
    if (!(await api('GET', `${path}/prizes`))?.items.length) {
      await api('POST', `${path}/prizes`, {
        eventVersion: await version(),
        name: prize,
        description: 'Premio de muestra.',
        deliveryConditions: 'Condiciones de entrega por definir.',
        position: 1,
      });
    }
    if (!(await api('GET', `${path}/terms`))?.items.length) {
      const terms = await api('POST', `${path}/terms`, {
        eventVersion: await version(),
        title: 'Bases de muestra',
        content: [
          {
            heading: 'Aviso',
            body: 'Texto de muestra, no son bases legales. No se venden tickets.',
          },
        ],
      });
      if (terms?.id) {
        await api('POST', `${path}/terms/${terms.id}/publish`, { eventVersion: await version() });
      }
    }
    if (method) {
      await api('PUT', `${path}/payment-methods`, {
        eventVersion: await version(),
        minUnits: 1,
        maxUnits: 10,
        durationMinutes: 60,
        activeLimit: 3,
        expiryPolicy: 'RELEASE_UNPAID',
        requirePhone: true,
        requireDocument: false,
        methodIds: [method.id],
      });
    }
  }
}

try {
  await session('/auth/login', { email, password });
  await settings();
  const brands = await catalogue();
  await motorcycles(brands);
  await workshop();
  await commerce();
  await raffles();

  for (const path of [
    '/products',
    '/products/brands',
    '/products/categories',
    '/motorcycles',
    '/motorcycles/models',
    '/services',
    '/gallery',
    '/banners',
    '/cms',
    '/promotions',
    '/raffles',
    '/payment-methods',
    '/customers',
    '/purchases',
    '/media',
  ]) {
    console.log(path, (await existing(path)).size);
  }
  await request('POST', '/auth/logout');
} finally {
  console.log('Creado:', JSON.stringify(counts));
  console.log(`Fallos (${failures.length}):\n${failures.slice(0, 40).join('\n')}`);
  await browser.close();
}
