import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { toMotorcycle, toRelated } from '@api/motorcycle.mappers';
import { Motorcycle } from '@api/motorcycle.models';
import { PAGE_SIZE, readFilters, toQueryParams } from '@api/motorcycle.query';
import { motorcycleDto, settingsDto } from '../../../../testing/content';
import { fail, httpProviders, next, ok, settle } from '../../../../testing/http';
import { MotorcycleDetail } from './motorcycle-detail';
import { Motorcycles } from './motorcycles';

const LIST = `/public/motorcycles?page=1&pageSize=${PAGE_SIZE}&sort=recent`;
const DETAIL = '/public/motorcycles/moto-de-prueba';
const ID = '00000000-0000-4000-8000-000000000001';

const read = (query: string) => {
  const params = new URLSearchParams(query);
  return readFilters((name) => params.get(name));
};

async function open(url: string) {
  TestBed.configureTestingModule({
    providers: [
      ...httpProviders,
      provideRouter(
        [
          { path: 'motocicletas', component: Motorcycles },
          { path: 'motocicletas/:slug', component: MotorcycleDetail },
        ],
        withComponentInputBinding(),
      ),
    ],
  });
  return RouterTestingHarness.create(url);
}

/** The requests around the list: hero banner, options and published business data. */
async function surroundings() {
  (await next('/public/banners?page=1&pageSize=1&placement=MOTORCYCLES')).flush(ok({ items: [] }));
  (await next('/public/motorcycles/brands?page=1&pageSize=100')).flush(
    ok({ items: [{ id: ID, name: 'Marca de prueba', slug: 'marca' }] }),
  );
  (await next('/public/motorcycles/models?page=1&pageSize=100')).flush(
    ok({ items: [{ id: ID, brandId: ID, name: 'Modelo X', variant: 'ABS', generation: null }] }),
  );
  (await next('/public/motorcycles/segments?page=1&pageSize=100')).flush(
    ok({ items: [{ segment: 'NAKED' }] }),
  );
}

const settings = async () => (await next('/public/settings')).flush(ok(settingsDto));
const text = (harness: RouterTestingHarness) => harness.routeNativeElement?.textContent ?? '';

describe('showroom filters', () => {
  it('keeps what the API accepts and drops the rest', () => {
    const filters = read(
      'condicion=usada&segmento=naked&disponibilidad=vendida&anioMin=2024&anioMax=2020' +
        '&ccMin=abc&precioMax=1500,5&orden=km-asc&marca=nope&q=a%40b&pagina=0',
    );

    expect(filters).toMatchObject({
      page: 1,
      sort: 'mileageAsc',
      condition: 'USED',
      segment: 'NAKED',
      availability: 'SOLD',
      minYear: '2020',
      maxYear: '2024',
      maxPrice: '1500.50',
    });
    expect(filters.minCc).toBeUndefined();
    expect(filters.brandId).toBeUndefined();
    expect(filters.q).toBeUndefined();
    expect(read(new URLSearchParams(toQueryParams(filters)).toString())).toEqual(filters);
  });
});

describe('motorcycle mapping', () => {
  const mapped = toMotorcycle('/api/v1', motorcycleDto as never) as Motorcycle;

  it('shows published specifications in their own units and omits empty groups', () => {
    expect(mapped.specifications.map((group) => group.name)).toEqual([
      'Motor',
      'Frenos',
      'Dimensiones',
      'Otros datos',
    ]);
    const values = mapped.specifications.flatMap((group) => group.items.map((item) => item.value));
    expect(values).toEqual(['649 cc', 'No', '190 kg', '3 u']);
    expect(mapped.mileage).toBe('12,500 km');
    expect(mapped.image?.url).not.toContain('evil');
  });

  it('has no price or offer on request', () => {
    const consult = toMotorcycle('/api/v1', {
      ...motorcycleDto,
      priceMode: 'CONSULT',
      price: null,
      effectivePrice: null,
    } as never) as Motorcycle;

    expect(consult.price).toBeNull();
    expect(consult.data.offer).toBeNull();
  });

  it('ignores related cards that are not motorcycles', () => {
    expect(toRelated('/api/v1', { kind: 'product', slug: 'x', title: 'x' } as never)).toBeNull();
  });
});

describe('showroom list', () => {
  it('lists new and used units with their availability', async () => {
    const harness = await open('/motocicletas');
    (await next(LIST)).flush(
      ok({
        items: [
          motorcycleDto,
          {
            ...motorcycleDto,
            id: ID,
            slug: 'otra',
            condition: 'NEW',
            availability: 'SOLD',
            priceMode: 'CONSULT',
            price: null,
            mileage: null,
            images: [],
          },
        ],
      }),
    );
    await surroundings();
    await settings();
    await settle();
    harness.detectChanges();

    for (const value of ['Usada', 'Nueva', 'Disponible', 'Vendida', 'Consultar precio']) {
      expect(text(harness)).toContain(value);
    }
    expect(harness.routeNativeElement?.querySelector('[rel="next"]')).toBeNull();
  });

  it('sends the URL filters and cancels the obsolete request', async () => {
    const harness = await open(`/motocicletas?marca=${ID}&condicion=nueva&pagina=2`);
    const stale = await next(
      `/public/motorcycles?page=2&pageSize=${PAGE_SIZE}&brandId=${ID}&condition=NEW&sort=recent`,
    );
    await harness.navigateByUrl('/motocicletas?ccMin=300');
    await next(`/public/motorcycles?page=1&pageSize=${PAGE_SIZE}&minCc=300&sort=recent`);

    expect(stale.cancelled).toBe(true);
  });

  it('tells an empty showroom apart from a failure', async () => {
    const harness = await open('/motocicletas');
    fail(await next(LIST), 400);
    await surroundings();
    await settle();
    harness.detectChanges();
    expect(harness.routeNativeElement?.querySelector('[role="alert"]')).not.toBeNull();
    expect(text(harness)).not.toContain('internal detail');

    harness.routeNativeElement
      ?.querySelector<HTMLButtonElement>('app-crt-load-state button')
      ?.click();
    (await next(LIST)).flush(ok({ items: [] }));
    await settle();
    harness.detectChanges();
    expect(text(harness)).toContain('Aún no hay motocicletas publicadas');
  });
});

describe('motorcycle detail', () => {
  it('shows the unit with a contextual WhatsApp message', async () => {
    const harness = await open('/motocicletas/moto-de-prueba');
    (await next(DETAIL)).flush(ok(motorcycleDto));
    await settings();
    (await next(`${DETAIL}/related?limit=3`)).flush(ok({ items: [] }));
    await settle();
    harness.detectChanges();

    expect(text(harness)).toContain('Ficha técnica');
    expect(text(harness)).toContain('Equipo de prueba');
    expect(text(harness)).not.toContain('Motocicletas relacionadas');
    const link = harness.routeNativeElement?.querySelector<HTMLAnchorElement>('.buy a');
    const message = new URL(link?.href ?? '').searchParams.get('text');
    expect(message).toContain(
      'Marca: Marca de prueba\nModelo: Modelo X\nVariante: ABS\nAño: 2022\nCondición: Usada\nCódigo: MOTO-1',
    );
    expect(message).toContain('¿Está disponible?');
  });

  it('shows the not found page for an unpublished motorcycle', async () => {
    const harness = await open('/motocicletas/moto-de-prueba');
    fail(await next(DETAIL), 404);
    await settle();
    harness.detectChanges();

    expect(text(harness)).toContain('Página no encontrada');
  });
});
