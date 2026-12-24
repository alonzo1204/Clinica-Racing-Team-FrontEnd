import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { PAGE_SIZE } from '@api/catalog.query';
import { productDto, settingsDto } from '../../../../testing/content';
import { fail, httpProviders, next, ok, settle } from '../../../../testing/http';
import { ProductDetail } from './product-detail';
import { Products } from './products';

const LIST = `/public/products?page=1&pageSize=${PAGE_SIZE}&sort=recent`;
const ID = '00000000-0000-4000-8000-000000000001';

async function open(url: string) {
  TestBed.configureTestingModule({
    providers: [
      ...httpProviders,
      provideRouter(
        [
          { path: 'productos', component: Products },
          { path: 'productos/:slug', component: ProductDetail },
        ],
        withComponentInputBinding(),
      ),
    ],
  });
  return RouterTestingHarness.create(url);
}

async function facets() {
  (await next('/public/products/brands?page=1&pageSize=100')).flush(ok({ items: [] }));
  (await next('/public/products/categories?page=1&pageSize=100')).flush(
    ok({
      items: [
        {
          id: ID,
          name: 'Categoría de prueba',
          attributes: [
            {
              key: 'material',
              name: 'Material',
              unit: null,
              type: 'TEXT',
              options: [],
              filterable: true,
            },
          ],
        },
      ],
    }),
  );
}

const settings = async () => (await next('/public/settings')).flush(ok(settingsDto));

const text = (harness: RouterTestingHarness) => harness.routeNativeElement?.textContent ?? '';

describe('catalogue list', () => {
  it('lists products and marks the sold out ones', async () => {
    const harness = await open('/productos');
    (await next(LIST)).flush(
      ok({ items: [{ ...productDto, availability: 'OUT_OF_STOCK', images: [] }] }),
    );
    await facets();
    await settings();
    await settle();

    expect(text(harness)).toContain('Producto de prueba');
    expect(text(harness)).toContain('Agotado');
    expect(text(harness)).toContain('Consultar reposición');
    expect(harness.routeNativeElement?.querySelector('[rel="next"]')).toBeNull();
  });

  it('asks the API for the filters of the URL and offers the next page when full', async () => {
    const harness = await open(`/productos?marca=${ID}&disponibilidad=disponible&pagina=2`);
    const request = await next(
      `/public/products?page=2&pageSize=${PAGE_SIZE}&brandId=${ID}&availability=AVAILABLE&sort=recent`,
    );
    request.flush(
      ok({
        items: Array.from({ length: PAGE_SIZE }, (_, i) => ({
          ...productDto,
          id: `${i}`,
          slug: `p-${i}`,
        })),
      }),
    );
    await facets();
    await settings();
    await settle();

    expect(harness.routeNativeElement?.querySelectorAll('app-product-card')).toHaveLength(
      PAGE_SIZE,
    );
    expect(
      harness.routeNativeElement?.querySelector('[rel="next"]')?.getAttribute('href'),
    ).toContain('pagina=3');
  });

  it('cancels the request a new filter makes obsolete', async () => {
    const harness = await open('/productos');
    const stale = await next(LIST);
    await harness.navigateByUrl('/productos?q=freno');
    await next(`/public/products?page=1&pageSize=${PAGE_SIZE}&q=freno&sort=recent`);

    expect(stale.cancelled).toBe(true);
  });

  it('explains an empty result and recovers from a failure', async () => {
    const harness = await open('/productos?q=nada');
    const url = `/public/products?page=1&pageSize=${PAGE_SIZE}&q=nada&sort=recent`;
    // Not a retried status: the failure shows at once.
    fail(await next(url), 400);
    await settle();
    harness.detectChanges();

    harness.routeNativeElement
      ?.querySelector<HTMLButtonElement>('app-crt-load-state button')
      ?.click();
    (await next(url)).flush(ok({ items: [] }));
    await settle();
    harness.detectChanges();
    await settle();

    expect(text(harness)).toContain('Ningún producto coincide');
  });
});

describe('product detail', () => {
  const PATH = '/public/products/producto-de-prueba';

  it('shows published data with a contextual WhatsApp message', async () => {
    const harness = await open('/productos/producto-de-prueba');
    (await next(PATH)).flush(ok(productDto));
    await settings();
    (await next(`${PATH}/related?limit=4`)).flush(ok({ items: [] }));
    await facets();
    await settle();
    harness.detectChanges();

    const page = text(harness);
    expect(page).toContain('SKU TEST-001');
    expect(page).toContain('Fabricante de prueba Modelo X');
    expect(page).toContain('Acero de prueba');
    expect(page).not.toContain('desconocido');
    expect(page).not.toContain('Productos relacionados');
    const link = harness.routeNativeElement?.querySelector<HTMLAnchorElement>('.buy a');
    const message = new URL(link?.href ?? '').searchParams.get('text');
    expect(message).toContain(
      'Producto: Producto de prueba\nMarca: Marca de prueba\nSKU: TEST-001',
    );
    expect(message).toContain('¿Está disponible?');
  });

  it('shows the not found page for an unpublished product', async () => {
    const harness = await open('/productos/producto-de-prueba');
    fail(await next(PATH), 404);
    await settle();
    harness.detectChanges();

    expect(text(harness)).toContain('Página no encontrada');
  });
});
