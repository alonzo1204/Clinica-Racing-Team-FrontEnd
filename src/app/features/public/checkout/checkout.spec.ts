import { toOptions, toPurchase } from '@api/checkout.models';
import { estimate } from './estimate';

describe('checkout rules', () => {
  it('estimates with exact cents', () => {
    expect(estimate('0.10', 3, 'PEN')).toContain('0.30');
    expect(estimate('19999999.99', 3, 'PEN')).toContain('59,999,999.97');
    expect(estimate('10', 1, 'PEN')).toBeNull();
    expect(estimate('10.00', 1.5, 'PEN')).toBeNull();
  });

  it('never assumes a purchase from an unreadable answer', () => {
    expect(() => toPurchase(null)).toThrow();
    expect(() => toPurchase({ id: 'p', status: 'PAID', total: '1.00', currency: 'PEN' })).toThrow();
  });

  it('offers no purchase without a complete policy', () => {
    expect(toOptions('/api/v1', { items: [], policy: null }).policy).toBeNull();
    expect(toOptions('/api/v1', { policy: { minUnits: 3, maxUnits: 1 } }).policy).toBeNull();
  });
});
