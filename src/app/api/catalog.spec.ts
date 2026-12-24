import { productDto } from '../../testing/content';
import { toProduct } from './catalog.mappers';
import { isFiltered, readFilters, toQueryParams } from './catalog.query';
import { ProductPublic } from './generated/catalog/model/productPublic';

const product = (changes: Record<string, unknown> = {}) =>
  toProduct('/api/v1', { ...productDto, ...changes } as unknown as ProductPublic);

const read = (query: string) => {
  const params = new URLSearchParams(query);
  return readFilters((name) => params.get(name));
};

const ID = '00000000-0000-4000-8000-000000000001';

describe('catalogue mapping', () => {
  it('shows a previous price only when the backend applied a lower one', () => {
    expect(product()).toMatchObject({
      price: expect.stringContaining('80.00'),
      previousPrice: expect.stringContaining('100.00'),
      available: true,
      offer: { amount: '80.00', currency: 'PEN' },
    });
    expect(product({ effectivePrice: '100.00' })?.previousPrice).toBeNull();
  });

  it('has no price, discount or offer when the price is on request', () => {
    expect(product({ priceMode: 'CONSULT', price: null, effectivePrice: null })).toMatchObject({
      price: null,
      previousPrice: null,
      offer: null,
    });
  });

  it('never treats an unknown availability as available', () => {
    expect(product({ availability: 'SOMETHING' })?.available).toBe(false);
  });

  it('builds image addresses itself and survives a product without images', () => {
    expect(product()?.image?.url).toBe(`/api/v1/public/media/${ID}/large`);
    expect(product({ images: [] })?.image).toBeNull();
  });

  it('lists only confirmed, specific compatibility', () => {
    expect(product()?.compatibilities).toEqual([
      {
        manufacturer: 'Fabricante de prueba',
        model: 'Modelo X',
        generation: null,
        variant: null,
        years: '2020 – 2022',
        notes: null,
      },
    ]);
    expect(product({ fitment: 'UNSPECIFIED' })?.compatibilities).toEqual([]);
  });
});

describe('catalogue filters in the URL', () => {
  it('round trips the supported filters', () => {
    const query = `q=freno&categoria=${ID}&marca=${ID}&disponibilidad=agotado&precioMin=10.00&precioMax=99.50&atributo=material&valor=acero&orden=precio-asc&pagina=3`;

    expect(new URLSearchParams(toQueryParams(read(query))).toString()).toBe(query);
  });

  it('drops whatever the API would reject', () => {
    const filters = read(
      'q=<x>&categoria=1&marca=abc&disponibilidad=si&precioMin=-1&orden=azar&pagina=0&atributo=material&valor=a',
    );

    expect(toQueryParams(filters)).toEqual({});
    expect(isFiltered(filters)).toBe(false);
  });

  it('formats amounts with two decimals and orders the range', () => {
    expect(read('precioMin=50&precioMax=9,5')).toMatchObject({
      minPrice: '9.50',
      maxPrice: '50.00',
    });
  });

  it('treats a page number alone as the unfiltered list', () => {
    expect(isFiltered({ ...read('pagina=2'), page: 1 })).toBe(false);
  });
});
