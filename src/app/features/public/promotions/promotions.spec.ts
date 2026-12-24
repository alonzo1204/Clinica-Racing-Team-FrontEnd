import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { toPromotion } from '@api/content.mappers';
import { CrtCountdown, remainingLabel } from '@shared/ui/countdown';
import { prices } from '@shared/util/format';
import { settingsDto } from '../../../../testing/content';
import { fail, httpProviders, next, ok, settle } from '../../../../testing/http';
import { Promotions } from './promotions';

const LIST = '/public/promotions?page=1&pageSize=24';
const campaign = (endsAt: string) => ({
  id: 'c1',
  name: 'Campaña de prueba',
  description: null,
  startsAt: '2020-01-01T00:00:00Z',
  endsAt,
  discountType: 'PERCENTAGE',
  value: '10.00',
  currency: null,
});

describe('published prices', () => {
  it('shows the effective price as sent, with a saving only when it is lower', () => {
    const lowered = prices({
      price: '200.00',
      effectivePrice: '150.00',
      saving: '50.00',
      currency: 'PEN',
    });
    expect(lowered.price).toContain('150.00');
    expect(lowered.previousPrice).toContain('200.00');
    expect(lowered.saving).toContain('-25%');

    expect(
      prices({ price: '200.00', effectivePrice: '200.00', saving: '0.00', currency: 'PEN' }),
    ).toMatchObject({ previousPrice: null, saving: null });
    expect(prices({ price: null, effectivePrice: '1.00', currency: 'PEN' }).price).toBeNull();
  });

  it('drops a campaign without a real end date', () => {
    expect(toPromotion(campaign('pronto') as never)).toBeNull();
    expect(toPromotion(campaign('2030-01-01T00:00:00Z') as never)?.benefit).toBe(
      '10% de descuento',
    );
  });
});

describe('countdown', () => {
  const create = (endsAt: string, platform = 'browser') => {
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: platform }] });
    const fixture = TestBed.createComponent(CrtCountdown);
    fixture.componentRef.setInput('endsAt', endsAt);
    let expired = 0;
    fixture.componentInstance.expired.subscribe(() => expired++);
    return { fixture, expired: () => expired };
  };

  it('formats the time left', () => {
    expect(remainingLabel(90_061_000)).toBe('1 d 1 h 1 min');
    expect(remainingLabel(65_000)).toBe('1 min 5 s');
  });

  it('counts down to the published instant and announces the end once', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    vi.setSystemTime(new Date('2030-01-01T00:00:00Z'));
    const { fixture, expired } = create('2030-01-01T00:00:02Z');
    fixture.detectChanges();
    TestBed.tick();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Quedan 0 min 2 s');
    expect(fixture.nativeElement.textContent).toContain('hora de Perú');

    vi.advanceTimersByTime(5000);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('El plazo publicado terminó');
    expect(expired()).toBe(1);
    fixture.destroy();
    vi.useRealTimers();
  });
});

describe('promotions page', () => {
  async function visit() {
    TestBed.configureTestingModule({
      providers: [
        ...httpProviders,
        provideRouter([{ path: 'promociones', component: Promotions }]),
      ],
    });
    return RouterTestingHarness.create('/promociones');
  }

  it('lists current campaigns with their validity', async () => {
    const harness = await visit();
    (await next(LIST)).flush(ok({ items: [campaign('2999-01-01T00:00:00Z')] }));
    (await next('/public/settings')).flush(ok(settingsDto));
    await settle();
    await harness.fixture.whenStable();
    const root = harness.routeNativeElement as HTMLElement;

    expect(root.textContent).toContain('Campaña de prueba');
    expect(root.textContent).toContain('Termina el');
    expect(root.querySelector('a[href^="https://wa.me/"]')).not.toBeNull();
  });

  it('asks the API again, once, when a published end is reached', async () => {
    const harness = await visit();
    const old = campaign('2001-01-01T00:00:00Z');
    (await next(LIST)).flush(ok({ items: [old] }));
    (await next('/public/settings')).flush(ok(settingsDto));
    // Still listed by the backend: shown as ended, and not asked for again.
    (await next(LIST)).flush(ok({ items: [old] }));
    await settle();
    await settle();

    expect(harness.routeNativeElement?.textContent).toContain('El plazo publicado terminó');
  });

  it('shows the failure instead of an empty list', async () => {
    const harness = await visit();
    fail(await next(LIST), 500);
    await settle();
    await harness.fixture.whenStable();

    expect(harness.routeNativeElement?.querySelector('[role="alert"]')).not.toBeNull();
    expect(harness.routeNativeElement?.textContent).not.toContain('No hay promociones');
  });
});
