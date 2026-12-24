import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { groupHits, toSearchHit } from '@api/search.mappers';
import { SearchHit } from '@api/search.models';
import { normalizeTerm } from '@api/search.query';
import { MEDIA_ID, settingsDto } from '../../../../testing/content';
import { fail, httpProviders, next, none, ok, settle } from '../../../../testing/http';
import { Search } from './search';
import { DEBOUNCE_MS, SearchPanel } from './search-panel';

const hit = (kind: string, slug: string, title: string, changes = {}) => ({
  kind,
  id: MEDIA_ID,
  slug,
  title,
  code: null,
  price: null,
  currency: null,
  effectivePrice: null,
  saving: null,
  promotion: null,
  availability: null,
  mediaId: null,
  ...changes,
});
const product = hit('product', 'producto-de-prueba', 'Producto de prueba', {
  code: 'TEST-1',
  price: '100.00',
  effectivePrice: '80.00',
  saving: '20.00',
  currency: 'PEN',
});
const service = hit('service', 'servicio-de-prueba', 'Servicio de prueba');
const url = (q: string, size: number) => `/public/search?page=1&pageSize=${size}&q=${q}`;
const wait = () => new Promise<void>((resolve) => setTimeout(resolve, DEBOUNCE_MS + 30));

describe('search values', () => {
  it('normalises the term as the API does', () => {
    expect(normalizeTerm('  casco   <negro>  ')).toBe('casco negro');
    expect(normalizeTerm('a'.repeat(100))).toHaveLength(80);
  });

  it('links every domain to an existing page and drops what cannot be linked', () => {
    const target = (dto: ReturnType<typeof hit>) => toSearchHit('/api/v1', dto as never)?.target;

    expect(target(service)).toEqual({ path: '/servicios/servicio-de-prueba' });
    expect(target(hit('category', 'c', 'Cat'))).toEqual({
      path: '/productos',
      query: { categoria: MEDIA_ID },
    });
    expect(target(hit('model', 'm', 'Modelo'))).toEqual({
      path: '/motocicletas',
      query: { modelo: MEDIA_ID },
    });
    expect(target(hit('brand', 'b', 'Marca'))).toEqual({ path: '/buscar', query: { q: 'Marca' } });
    expect(target(hit('raffle', 'r', 'Sorteo'))).toBeUndefined();
    expect(target(hit('product', '../x', 'Mal'))).toBeUndefined();
  });

  it('keeps the API order inside and between groups and never invents a price', () => {
    const hits = [service, product, hit('product', 'otro', 'Otro')].map(
      (dto) => toSearchHit('/api/v1', dto as never) as SearchHit,
    );
    const groups = groupHits(hits);

    expect(groups.map((group) => group.kind)).toEqual(['service', 'product']);
    expect(groups[1].hits[0].price).toContain('80.00');
    expect(groups[1].hits[0].previousPrice).toContain('100.00');
    expect(groups[1].hits[0].saving).toContain('20%');
    expect(groups[1].hits[1].price).toBeNull();
  });
});

describe('search panel', () => {
  async function open() {
    TestBed.configureTestingModule({
      providers: [...httpProviders, provideRouter([{ path: '**', children: [] }])],
    });
    const fixture = TestBed.createComponent(SearchPanel);
    fixture.componentRef.setInput('open', true);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const input = root.querySelector('input') as HTMLInputElement;
    const type = async (value: string) => {
      input.value = value;
      input.dispatchEvent(new Event('input'));
      await settle();
    };
    const press = async (key: string) => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      await settle();
    };
    return { fixture, root, input, type, press };
  }

  it('waits for two characters and a pause, then asks once', async () => {
    const { type } = await open();
    await type('c');
    await wait();
    await type('ca');
    await type('cas');
    await wait();

    const request = await next(url('cas', 8));
    request.flush(ok({ items: [] }));
    await settle();
    await none(url('ca', 8));
  });

  it('cancels the older request, so a late answer cannot win', async () => {
    const { root, type } = await open();
    await type('cas');
    await wait();
    const first = await next(url('cas', 8));
    await type('casco');

    expect(first.cancelled).toBe(true);
    await wait();
    (await next(url('casco', 8))).flush(ok({ items: [product] }));
    await settle();
    expect(root.querySelectorAll('[role="option"]')).toHaveLength(1);
  });

  it('is driven by the keyboard as a combobox', async () => {
    const { root, input, type, press } = await open();
    await type('prueba');
    await wait();
    (await next(url('prueba', 8))).flush(ok({ items: [product, service] }));
    await settle();

    const options = root.querySelectorAll('[role="option"]');
    expect(input.getAttribute('aria-expanded')).toBe('true');
    await press('ArrowUp');
    expect(input.getAttribute('aria-activedescendant')).toBe(options[1].id);
    await press('ArrowDown');
    expect(options[0].getAttribute('aria-selected')).toBe('true');
    await press('Enter');

    await vi.waitFor(() =>
      expect(TestBed.inject(Router).url).toBe('/productos/producto-de-prueba'),
    );
  });

  it('searches the whole term on Enter and closes on Escape', async () => {
    const { fixture, type, press } = await open();
    await type('casco');
    await press('Enter');
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/buscar?q=casco'));
    expect(fixture.componentInstance.open()).toBe(false);

    fixture.componentRef.setInput('open', true);
    await fixture.whenStable();
    await press('Escape');
    expect(fixture.componentInstance.open()).toBe(false);
  });

  it('reports the rate limit without retrying on its own', async () => {
    const { root, type } = await open();
    await type('casco');
    await wait();
    fail(await next(url('casco', 8)), 429);
    await settle();
    await wait();

    expect(root.querySelector('[role="alert"]')?.textContent).toContain('Demasiados intentos');
    expect(root.textContent).not.toContain('internal detail');
    root.querySelector<HTMLButtonElement>('.failure button')?.click();
    await wait();
    (await next(url('casco', 8))).flush(ok({ items: [] }));
    await settle();
    expect(root.textContent).toContain('Sin resultados');
  });
});

describe('search results page', () => {
  async function visit(path: string) {
    TestBed.configureTestingModule({
      providers: [...httpProviders, provideRouter([{ path: 'buscar', component: Search }])],
    });
    return RouterTestingHarness.create(path);
  }

  it('groups the results of the term kept in the URL', async () => {
    const harness = await visit('/buscar?q=prueba');
    (await next(url('prueba', 24))).flush(
      ok({ items: [product, service, hit('brand', 'b', 'Marca de prueba')] }),
    );
    (await next('/public/settings')).flush(ok(settingsDto));
    await settle();
    const root = harness.routeNativeElement as HTMLElement;

    expect([...root.querySelectorAll('h3')].map((node) => node.textContent)).toEqual(
      expect.arrayContaining(['Productos', 'Servicios', 'Marcas']),
    );
    expect(root.textContent).toContain('Ahorras');
    expect(root.querySelector(`a[href="/motocicletas?marca=${MEDIA_ID}"]`)).not.toBeNull();
    expect(root.querySelector('[rel="next"]')).toBeNull();
    expect(document.head.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe(
      'noindex',
    );
  });

  it('asks nothing for a term that is too short', async () => {
    const harness = await visit('/buscar?q=a');
    await settle();

    expect(harness.routeNativeElement?.textContent).toContain('Escribe al menos 2');
    expect(harness.routeNativeElement?.querySelector('app-crt-load-state')).toBeNull();
  });
});
