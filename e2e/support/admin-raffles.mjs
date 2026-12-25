// Test double of the raffle administration used by e2e/admin-raffles.spec.ts. Fictitious data;
// the "winner" is a fixed string and nothing is ever drawn.
import { randomUUID } from 'node:crypto';

const now = '2026-01-01T15:00:00Z';
const raffle = (suffix, over) => ({
  id: `00000000-0000-4000-8000-0000000006${suffix}`,
  code: `E2E-${suffix}`,
  slug: `sorteo-admin-${suffix}`,
  name: `Sorteo admin ${suffix}`,
  summary: 'Resumen',
  description: 'Descripción',
  seo: {},
  images: [],
  featured: false,
  streamUrl: null,
  unitPrice: '10.00',
  currency: 'PEN',
  capacity: 100,
  publishAt: now,
  opensAt: now,
  closesAt: '2026-02-01T15:00:00Z',
  drawAt: '2026-02-02T15:00:00Z',
  timeZone: 'America/Lima',
  ticketMode: 'LEGACY',
  numberFrom: 1,
  numberTo: 100,
  ticketWidth: null,
  blockSize: null,
  refillThreshold: null,
  winnerMode: 'INTERNAL_DRAW',
  version: 1,
  createdAt: now,
  updatedAt: now,
  archivedAt: null,
  state: 'DRAFT',
  published: false,
  ...over,
});

const raffles = new Map(
  [
    raffle('01', {}),
    raffle('02', { state: 'OPEN', published: true }),
    raffle('03', { state: 'READY_TO_DRAW', published: true }),
  ].map((item) => [item.id, item]),
);
const prizes = new Map(); // raffle id -> prizes
const results = new Map(); // raffle id -> results

const bump = (item, changes) => Object.assign(item, changes, { version: item.version + 1 });
const pageOf = (items) => ({ page: 1, pageSize: 20, items });

/** Returns `false` when the path does not belong to raffles. */
export function adminRafflesApi(req, url, body, reply) {
  const path = url.pathname.slice('/api/v1/admin/'.length);
  const done = (status, data) => (reply(status, data), true);
  if (path === 'participants') {
    return done(200, pageOf([{ id: 'part-1', customerId: 'cust-1', createdAt: now, version: 1 }]));
  }
  if (path === 'customers/cust-1') {
    return done(200, { id: 'cust-1', firstName: 'Persona', lastName: 'De Prueba' });
  }
  if (path === 'purchases') {
    const purchase = {
      id: 'buy-1',
      code: 'codigo-de-prueba',
      status: 'CONFIRMED',
      units: 2,
      total: '20.00',
      currency: 'PEN',
      createdAt: now,
    };
    return done(200, pageOf([purchase]));
  }
  if (path === 'audit') return done(200, pageOf([]));
  if (path === 'raffles' && req.method === 'GET') {
    const state = url.searchParams.get('state');
    return done(200, pageOf([...raffles.values()].filter((r) => !state || r.state === state)));
  }

  const [root, id, ...rest] = path.split('/');
  if (root !== 'raffles') return false;
  const item = raffles.get(id);
  if (!item) return done(404);
  const action = rest.join('/');
  const post = req.method === 'POST';

  if (!action) {
    if (req.method === 'GET') return done(200, item);
    if (body.version !== item.version) return done(409);
    if (item.published && 'unitPrice' in body) return done(409);
    return done(200, bump(item, body));
  }
  if (action === 'prizes') {
    const list = prizes.get(id) ?? [];
    if (!post) return done(200, { ...pageOf(list), eventVersion: item.version });
    if (body.eventVersion !== item.version) return done(409);
    const prize = { ...body, id: randomUUID(), version: 1, active: true, eventId: id };
    prizes.set(id, [...list, prize]);
    bump(item, {});
    return done(201, prize);
  }
  if (action === 'terms' && !post) {
    return done(200, { ...pageOf([]), eventVersion: item.version });
  }
  if (action === 'tickets/summary') {
    return done(200, { capacity: item.capacity, issued: 2, reserved: 0, available: 98 });
  }
  if (action === 'tickets') {
    return done(200, pageOf([{ id: 'ticket-a', status: 'ASSIGNED', assigned_at: now }]));
  }
  if (action === 'closing') {
    return done(200, {
      state: item.state,
      version: item.version,
      reserved: 0,
      confirmed: 2,
      issued: 2,
      unissued: 0,
      pending: 0,
      issues: 0,
      snapshot: { quantity: 2 },
      rights: [],
      results: results.get(id) ?? [],
    });
  }
  if (action === 'closing/draw') {
    if (body.version !== item.version || !body.reason) return done(409);
    bump(item, { state: 'COMPLETED' });
    results.set(id, [
      { id: randomUUID(), prize_id: 'p', algorithm: 'STUB', created_at: now, code: '000042' },
    ]);
    return done(200, { state: item.state, version: item.version, result: {} });
  }
  if (action === 'pause') {
    if (body.version !== item.version) return done(409);
    return done(200, bump(item, { state: 'PAUSED' }));
  }
  return done(404);
}
