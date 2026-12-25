// Test double of the admin endpoints used by e2e/admin.spec.ts. Fictitious data, in memory.
import { randomUUID } from 'node:crypto';

export const FULL_PERMISSIONS = [
  'event.read',
  'automation.read',
  'automation.manage',
  'delivery.read',
  'delivery.manage',
  'analytics.read',
  'finance.read',
  'payment.approve',
  'payment.reconcile',
  'payment.verify',
  'payment.void',
  'payment.review',
  'payment.evidence.read',
  'payment.method.read',
  'payment.method.manage',
  'event.manage',
  'winner.manage',
  'purchase.read',
  'participant.read',
  'customer.read',
  'ticket.manage',
  'audit.read',
  'business.settings.read',
  'business.settings.manage',
  'media.read',
  'media.manage',
  ...['cms', 'banner', 'service', 'gallery', 'motorcycle', 'promotion', 'catalog'].flatMap(
    (name) => [`${name}.read`, `${name}.manage`],
  ),
];

const stores = new Map();
const media = [];

/** Each collection starts empty; `?q=` filters by the serialised record. */
export function adminApi(req, url, body, reply) {
  const path = url.pathname.slice('/api/v1/admin/'.length);
  if (path === 'media' && req.method === 'POST') {
    const asset = {
      id: randomUUID(),
      original_name: req.headers['x-file-name'],
      mime: req.headers['content-type'],
      bytes: Number(req.headers['content-length']),
      width: 8,
      height: 8,
      visibility: 'public',
      purpose: url.searchParams.get('purpose'),
      status: 'available',
      variants: { thumbnail: {} },
      created_at: new Date().toISOString(),
    };
    media.unshift(asset);
    return reply(201, asset);
  }
  if (path === 'media') return reply(200, { page: 1, pageSize: 20, items: media });

  const match =
    /^(services|cms|banners|gallery|promotions|products)(?:\/([^/]+))?(?:\/(publish|unpublish))?$/.exec(
      path,
    );
  if (!match) return reply(404);
  const [, name, id, action] = match;
  if (!stores.has(name)) stores.set(name, new Map());
  const store = stores.get(name);

  if (!id) {
    if (req.method === 'POST') {
      const now = new Date().toISOString();
      const record = {
        ...body,
        id: randomUUID(),
        version: 1,
        status: 'DRAFT',
        createdAt: now,
        updatedAt: now,
        archivedAt: null,
      };
      store.set(record.id, record);
      return reply(201, record);
    }
    const q = url.searchParams.get('q');
    const items = [...store.values()].filter((item) => !q || JSON.stringify(item).includes(q));
    return reply(200, { page: 1, pageSize: 20, items });
  }

  const record = store.get(id);
  if (!record) return reply(404);
  if (req.method === 'GET') return reply(200, record);
  // Optimistic locking, like the backend. The word "conflicto" forces a concurrent change.
  if (body.version !== record.version || JSON.stringify(body).includes('conflicto')) {
    return reply(409);
  }
  const status = action
    ? action === 'publish'
      ? 'PUBLISHED'
      : 'DRAFT'
    : req.method === 'DELETE'
      ? 'ARCHIVED'
      : record.status;
  const next = { ...record, ...body, id, status, version: record.version + 1 };
  store.set(id, next);
  return reply(200, next);
}
