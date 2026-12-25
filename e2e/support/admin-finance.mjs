// Test double of the financial endpoints used by e2e/admin-finance.spec.ts. Fictitious data:
// no money, receipt or payment is real.
import { Buffer } from 'node:buffer';

const now = '2026-01-01T15:00:00Z';
const PURCHASE = '00000000-0000-4000-8000-000000000701';
const ATTEMPT = '00000000-0000-4000-8000-000000000702';
const MOVEMENT = '00000000-0000-4000-8000-000000000703';
const SHORT = '00000000-0000-4000-8000-000000000704';

const purchase = {
  id: PURCHASE,
  code: 'compra-por-revisar',
  status: 'UNDER_REVIEW',
  units: 2,
  total: '20.00',
  currency: 'PEN',
  version: 2,
  createdAt: now,
  attempts: [{ id: ATTEMPT, status: 'SUBMITTED', submittedAt: now, version: 1 }],
};
const movement = (id, amount) => ({
  id,
  version: 1,
  status: 'UNMATCHED',
  source: 'MANUAL',
  amount,
  currency: 'PEN',
  operation_at: now,
  received_at: now,
  reference: 'OP-123',
  destination: '000 000 000',
});
const movements = [movement(MOVEMENT, '20.00'), movement(SHORT, '19.99')];

const pageOf = (items) => ({ page: 1, pageSize: 20, items });

/** Returns `false` when the path does not belong to finance. */
export function adminFinanceApi(req, res, url, body, reply) {
  const path = url.pathname.slice('/api/v1/admin/'.length);
  const done = (status, data) => (reply(status, data), true);
  if (path === 'payment-providers') {
    return done(200, { items: [{ code: 'PAYCAP', status: 'STANDBY', reason: 'sin contrato' }] });
  }
  if (path === 'purchases' && url.searchParams.get('eventId') === null) {
    const status = url.searchParams.get('status');
    return done(200, pageOf(!status || status === purchase.status ? [purchase] : []));
  }
  if (path === `purchases/${PURCHASE}`) return done(200, purchase);
  if (path === `purchases/${PURCHASE}/attempts/${ATTEMPT}`) {
    return done(200, {
      ...purchase.attempts[0],
      expected: '20.00',
      declared: '20.00',
      currency: 'PEN',
      reference: 'OP-123',
      operationAt: now,
      destination: { name: 'Billetera de prueba', destination: '000 000 000' },
    });
  }
  if (path === `purchases/${PURCHASE}/attempts/${ATTEMPT}/receipt`) {
    res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' });
    res.end(Buffer.from('89504e470d0a1a0a', 'hex'));
    return true;
  }
  if (path === 'payment-methods' && req.method === 'GET') {
    const method = { id: 'method-1', version: 1, active: true, name: 'Billetera de prueba' };
    const rest = { type: 'YAPE', currency: 'PEN', holder: 'Titular ficticio' };
    const destination = { destination: '000 000 000', instructions: 'Dato de prueba' };
    return done(200, pageOf([{ ...method, ...rest, ...destination }]));
  }
  if (path === 'payment-movements') return done(200, pageOf(movements));
  const one = movements.find((item) => path === `payment-movements/${item.id}`);
  if (one) return done(200, one);
  const voided = movements.find((item) => path === `payment-movements/${item.id}/void`);
  if (voided) {
    if (body.version !== voided.version || voided.status === 'VOIDED') return done(409);
    Object.assign(voided, { status: 'VOIDED', version: voided.version + 1 });
    return done(200, { id: voided.id, status: voided.status, version: voided.version });
  }
  if (path === 'payments/approve') {
    if (body.purchaseVersion !== purchase.version) return done(409);
    if (body.movementId !== MOVEMENT) {
      return done(200, { classification: 'AMOUNT_MISMATCH', approvalId: null });
    }
    Object.assign(purchase, { status: 'CONFIRMED', version: purchase.version + 1 });
    purchase.attempts = [{ ...purchase.attempts[0], status: 'APPROVED' }];
    return done(200, { classification: 'MATCHED', approvalId: 'approval-1' });
  }
  if (path === 'payment-cases') {
    const item = { id: 'case-1', reason: 'UNMATCHED', status: 'OPEN', version: 1 };
    return done(200, pageOf([{ ...item, detected_at: now }]));
  }
  if (path === 'reconciliation-results') {
    const row = { id: 'r1', outcome: 'REVIEW_REQUIRED', amount: '20.00', currency: 'PEN' };
    return done(200, pageOf([{ ...row, updatedAt: now, explanation: 'Dato de prueba' }]));
  }
  if (path === 'evidence-extractions') {
    const row = { id: 'x1', status: 'INCOMPLETE', updatedAt: now, fields: { amount: '20.00' } };
    return done(200, pageOf([row]));
  }
  return false;
}
