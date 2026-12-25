import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideApiBasePaths } from '../base-paths';
import { AdminFinanceApi, DecisionResult } from './admin-finance.api';

describe('AdminFinanceApi', () => {
  function setup() {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideApiBasePaths()],
    });
    return {
      api: TestBed.inject(AdminFinanceApi),
      http: TestBed.inject(HttpTestingController),
    };
  }
  const decision = {
    movementId: 'm',
    purchaseId: 'p',
    attemptId: 'a',
    version: 1,
    purchaseVersion: 1,
    movementVersion: 1,
    idempotencyKey: 'k',
    reason: 'STATEMENT_CHECKED' as const,
  };

  it('reports an approval only with an approval id', () => {
    const { api, http } = setup();
    let result: DecisionResult | undefined;
    api.decide(true, decision).subscribe((value) => (result = value));
    http
      .expectOne((r) => r.url.endsWith('/admin/payments/approve'))
      .flush({ success: true, meta: {}, data: { classification: 'MATCHED' } });
    expect(result).toEqual({ classification: 'MATCHED', approvalId: null });
  });

  it('keeps amounts as the exact text the server sent', () => {
    const { api, http } = setup();
    let amount = '';
    api.reconciliations(1, '').subscribe((rows) => (amount = rows[0].amount));
    http
      .expectOne((r) => r.url.endsWith('/admin/reconciliation-results'))
      .flush({ data: { items: [{ id: 'r', amount: '12345678901234.10' }] } });
    expect(amount).toBe('12345678901234.10');
  });

  it('voids a movement with its version, reason and note', () => {
    const { api, http } = setup();
    api.voidMovement('m', 3, 'WRONG_AMOUNT', 'importe mal digitado').subscribe();
    const sent = http.expectOne((r) => r.url.endsWith('/admin/payment-movements/m/void'));
    expect(sent.request.body).toEqual({
      version: 3,
      reason: 'WRONG_AMOUNT',
      note: 'importe mal digitado',
    });
  });

  it('refuses an unreadable answer', () => {
    const { api, http } = setup();
    let failed = false;
    api.providers().subscribe({ error: () => (failed = true) });
    http.expectOne((r) => r.url.endsWith('/admin/payment-providers')).flush({ data: {} });
    expect(failed).toBe(true);
  });
});
