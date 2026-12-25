// Test double of automation, notifications and analytics used by e2e/admin-operations.spec.ts.
// Fictitious data: nothing runs and no message is sent.
const now = '2026-01-01T15:00:00Z';

const automations = [
  { code: 'test.cleanup', description: 'Limpieza de prueba', sensitive: false },
  { code: 'test.payments', description: 'Pagos de prueba', sensitive: true },
].map((item) => ({
  ...item,
  enabled: true,
  pausedAt: null,
  frequencySeconds: 3600,
  nextRunAt: now,
  version: 1,
}));

const job = (id, code) => ({
  id,
  code,
  origin: 'SCHEDULER',
  status: 'FAILED',
  attempts: 3,
  maxAttempts: 3,
  createdAt: now,
  finishedAt: now,
  lastError: 'ERROR_DE_PRUEBA',
  version: 1,
  payload: { secret: 'no-debe-verse' },
});
const jobs = [job('job-1', 'test.cleanup'), job('job-2', 'test.payments')];

const pageOf = (items) => ({ page: 1, pageSize: 20, items });
const delivery = (id, status) => ({
  id,
  channel: 'EMAIL',
  kind: 'TICKETS',
  status,
  attempts: 1,
  created_at: now,
  version: 1,
});

/** Returns `false` when the path does not belong to operations. */
export function adminOperationsApi(req, url, body, reply) {
  const path = url.pathname.slice('/api/v1/admin/'.length);
  const done = (status, data) => (reply(status, data), true);
  if (path === 'automation') return done(200, { items: automations });
  const toggle = /^automation\/([\w.]+)\/(pause|resume)$/.exec(path);
  if (toggle) {
    const item = automations.find((a) => a.code === toggle[1]);
    if (!item || body.version !== item.version || !body.reason) return done(409);
    Object.assign(item, {
      pausedAt: toggle[2] === 'pause' ? now : null,
      version: item.version + 1,
    });
    return done(200, {});
  }
  if (path === 'automation/jobs') return done(200, pageOf(jobs));
  if (path === 'automation/incidents') return done(200, pageOf([]));
  if (path === 'operations/alerts') return done(200, pageOf([]));
  if (path === 'operations/overview') {
    return done(200, {
      generatedAt: now,
      queue: { pending: 4, running: 0 },
      last24Hours: { completed: 10, failed: 2, uncertain: 0 },
      processes: [{ name: 'uno', kind: 'worker', state: 'STALE' }],
      providers: [
        { name: 'telegram', status: 'NOT_CONFIGURED' },
        { name: 'paycap', status: 'UNKNOWN' },
      ],
    });
  }
  if (path === 'deliveries/summary') return done(200, { items: [{ status: 'SENT', count: 3 }] });
  if (path === 'deliveries') {
    return done(200, pageOf([delivery('d-1', 'SENT'), delivery('d-2', 'PERMANENT')]));
  }
  if (path === 'analytics') {
    const days = Number(url.searchParams.get('days'));
    const totals = [{ type: 'PRODUCT_VIEW', current: String(days), previous: '5' }];
    return done(200, { page: 1, pageSize: 20, days, totals, top: [], promotions: [] });
  }
  if (path === 'analytics/search-demand') return done(200, { ...pageOf([]), days: 30 });
  return false;
}
