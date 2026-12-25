import { toOwnPurchase, toTicketSheet } from './customer-purchases.api';

const purchase = {
  id: 'p',
  code: 'c',
  status: 'UNDER_REVIEW',
  total: '20.00',
  currency: 'PEN',
  units: 2,
  eventId: 'e',
  createdAt: '2026-01-01T15:00:00Z',
  attempts: [{ status: 'SUBMITTED' }],
};

describe('customer purchase mappers', () => {
  it('keeps the server amount and latest payment state', () => {
    const item = toOwnPurchase(purchase);
    expect(item.total).toBe('20.00');
    expect(item.payment).toBe('Comprobante enviado');
  });

  it('refuses an unreadable purchase', () => {
    expect(() => toOwnPurchase({ ...purchase, status: 'PAID' })).toThrow();
  });

  it('lists only issued tickets and never claims delivery', () => {
    const sheet = toTicketSheet({
      status: 'CONFIRMED',
      event: 'Sorteo',
      deliveryStatus: 'SENT',
      legacyPending: 1,
      tickets: [{ id: '1', code: '000001' }, { id: '2' }],
    });
    expect(sheet.tickets).toEqual([{ id: '1', code: '000001' }]);
    expect(sheet.delivery).toContain('no confirma');
    expect(sheet.legacyPending).toBe(1);
    expect(sheet.hasNext).toBe(false);
  });

  it('refuses an answer without a ticket list', () => {
    expect(() => toTicketSheet({ status: 'CONFIRMED' })).toThrow();
  });
});
