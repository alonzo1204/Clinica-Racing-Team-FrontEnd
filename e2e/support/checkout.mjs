// Stub of the checkout rules that matter to the frontend: CSRF, credential schemes, idempotency
// per buyer, purchase versions and grants. Fictitious data; nothing is ever really paid.
import { randomUUID } from 'node:crypto';

const METHOD = '00000000-0000-4000-8000-000000000401';
const EVENT = '00000000-0000-4000-8000-000000000301';
const guests = new Set();
const purchases = new Map(); // id -> { owner, key, email, purchase }
const grants = new Map(); // purchase grant -> purchase id

const paymentOptions = {
  items: [
    {
      id: METHOD,
      name: 'Billetera de prueba',
      type: 'YAPE',
      currency: 'PEN',
      holder: 'Titular ficticio',
      destination: '000 000 000',
      instructions: 'Instrucciones ficticias.',
      qrId: null,
      position: 0,
    },
  ],
  policy: {
    minUnits: 1,
    maxUnits: 5,
    durationMinutes: 30,
    requirePhone: false,
    requireDocument: false,
  },
};

// One already confirmed purchase of the signed in customer.
const SEEDED = '00000000-0000-4000-8000-000000000501';
purchases.set(SEEDED, {
  owner: 'member',
  key: 'seed',
  email: 'customer@example.test',
  purchase: {
    id: SEEDED,
    code: '00000000-0000-4000-8000-000000000502',
    eventId: EVENT,
    units: 2,
    unitPrice: '10.00',
    currency: 'PEN',
    total: '20.00',
    createdAt: '2026-01-01T15:00:00Z',
    expiresAt: '2026-01-01T15:30:00Z',
    version: 3,
    status: 'CONFIRMED',
    attempts: [{ id: SEEDED, status: 'APPROVED', reason: null }],
  },
});

const view = (row) => ({ ...row.purchase });

/** Returns `false` when the path is not part of the checkout. */
export function checkoutApi(req, res, path, body, { send, origin, member }) {
  const post = req.method === 'POST';
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  const forbidden = () =>
    post && (req.headers.origin !== origin || req.headers['x-crt-csrf'] !== '1');
  const buyer =
    scheme === 'Guest' && guests.has(token)
      ? `guest:${token}`
      : scheme === 'Bearer' && member(token)
        ? 'member'
        : null;
  const reply = (status, data) => (send(res, status, data), true);

  if (/^\/public\/raffles\/[\w-]+\/payment-methods$/.test(path)) return reply(200, paymentOptions);
  if (/^\/public\/raffles\/[\w-]+\/guest-session$/.test(path)) {
    if (forbidden()) return reply(403);
    const issued = randomUUID();
    guests.add(issued);
    return reply(201, {
      token: issued,
      expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
    });
  }
  if (/^\/public\/raffles\/[\w-]+\/purchases$/.test(path)) {
    if (forbidden()) return reply(403);
    if (!buyer) return reply(401);
    const prior = [...purchases.values()].find(
      (row) => row.owner === buyer && row.key === body.idempotencyKey,
    );
    if (prior) return reply(201, view(prior));
    if (body.units > 4) return reply(409);
    const id = randomUUID();
    const row = {
      owner: buyer,
      key: body.idempotencyKey,
      email: body.guest?.email ?? 'customer@example.test',
      purchase: {
        id,
        code: randomUUID(),
        eventId: EVENT,
        createdAt: new Date().toISOString(),
        units: body.units,
        unitPrice: '10.00',
        currency: 'PEN',
        total: `${body.units * 10}.00`,
        expiresAt: new Date(Date.now() + 1_800_000).toISOString(),
        version: 1,
        status: 'PENDING_PAYMENT',
        attempts: [],
      },
    };
    purchases.set(id, row);
    return reply(201, view(row));
  }

  if (path === '/customer/access/request') return reply(202, { accepted: true });
  if (path === '/customer/access/exchange') {
    const row = [...purchases.values()].find((item) => item.purchase.code === body.code);
    if (!row || body.proof !== '123456') return reply(401);
    const issued = randomUUID();
    grants.set(issued, row.purchase.id);
    return reply(200, { purchaseId: row.purchase.id, token: issued, expiresAt: '' });
  }
  if (path === '/customer/purchases' && !post) {
    if (buyer !== 'member') return reply(401);
    const status = new URL(req.url, origin).searchParams.get('status');
    const items = [...purchases.values()]
      .filter((row) => row.owner === 'member' && (!status || row.purchase.status === status))
      .map(view);
    return reply(200, { page: 1, pageSize: 20, items });
  }

  const claim = path.match(/^\/customer\/purchases\/([\w-]+)\/claim\/(request|confirm)$/);
  if (claim) {
    if (forbidden()) return reply(403);
    if (buyer !== 'member') return reply(401);
    if (claim[2] === 'request') return reply(202, { accepted: true });
    const row = purchases.get(claim[1]);
    if (!row || body.proof !== '654321') return reply(401);
    row.owner = 'member';
    return reply(200, { accepted: true });
  }

  const match = path.match(/^\/customer\/purchases\/([\w-]+)(?:\/([\w-]+))?$/);
  if (!match) return false;
  const [, id, action] = match;
  const row = purchases.get(id);
  const granted = scheme === 'Purchase' && action === 'tickets' && grants.get(token) === id;
  if (!granted && (!buyer || row?.owner !== buyer)) return reply(row && buyer ? 404 : 401);
  if (forbidden()) return reply(403);
  if (!action) return reply(200, view(row));
  if (action === 'resend') return reply(202, { accepted: true });
  if (action === 'tickets') {
    const confirmed = row.purchase.status === 'CONFIRMED';
    return reply(200, {
      purchaseId: id,
      status: row.purchase.status,
      units: row.purchase.units,
      event: 'Sorteo de prueba',
      confirmedAt: confirmed ? new Date().toISOString() : null,
      tickets: !confirmed
        ? []
        : id === SEEDED
          ? [
              { id: 'ticket-1', code: '000101' },
              { id: 'ticket-2', code: '000102' },
            ]
          : [{ id, code: '000777' }],
    });
  }
  if (action === 'cancel') {
    row.purchase = { ...row.purchase, status: 'CANCELLED', version: row.purchase.version + 1 };
    return reply(200, view(row));
  }
  if (action === 'attempts') {
    if (
      Number(req.headers['x-purchase-version']) !== row.purchase.version ||
      req.headers['x-amount'] !== row.purchase.total ||
      req.headers['x-method-id'] !== METHOD ||
      !req.headers['content-type']?.startsWith('image/')
    ) {
      return reply(409);
    }
    row.purchase = {
      ...row.purchase,
      status: 'UNDER_REVIEW',
      version: row.purchase.version + 1,
      attempts: [{ id: randomUUID(), status: 'SUBMITTED', reason: null }],
    };
    return reply(201, view(row));
  }
  return false;
}
