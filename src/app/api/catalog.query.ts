/**
 * Catalogue filters and their URL form. Only the filters of `GET /public/products` exist, and
 * anything malformed in a shared URL is dropped instead of reaching the API.
 */
export const PAGE_SIZE = 12;

export const SORTS = [
  { param: 'recientes', api: 'recent', label: 'Más recientes' },
  { param: 'nombre', api: 'name', label: 'Nombre (A–Z)' },
  { param: 'precio-asc', api: 'priceAsc', label: 'Precio: menor a mayor' },
  { param: 'precio-desc', api: 'priceDesc', label: 'Precio: mayor a menor' },
] as const;

export const AVAILABILITY = [
  { param: 'disponible', api: 'AVAILABLE', label: 'Disponible' },
  { param: 'agotado', api: 'OUT_OF_STOCK', label: 'Agotado' },
] as const;

export interface CatalogFilters {
  readonly page: number;
  readonly sort: (typeof SORTS)[number]['api'];
  readonly q?: string;
  readonly brandId?: string;
  readonly categoryId?: string;
  readonly availability?: (typeof AVAILABILITY)[number]['api'];
  readonly minPrice?: string;
  readonly maxPrice?: string;
  readonly attribute?: string;
  readonly value?: string;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SAFE = /^[^<>]+$/;

const safe = (value: string | null, max: number) => {
  const trimmed = value?.trim();
  return trimmed && trimmed.length <= max && SAFE.test(trimmed) ? trimmed : undefined;
};

/** The API wants exactly two decimals. */
function amount(value: string | null): string | undefined {
  const match = /^(\d{1,12})(?:[.,](\d{1,2}))?$/.exec(value?.trim() ?? '');
  return match ? `${Number(match[1])}.${(match[2] ?? '').padEnd(2, '0')}` : undefined;
}

export function readFilters(get: (name: string) => string | null): CatalogFilters {
  const id = (name: string) => {
    const value = get(name);
    return value && UUID.test(value) ? value : undefined;
  };
  const page = Number(get('pagina'));
  const categoryId = id('categoria');
  // The API accepts an attribute only with its category and a value.
  const attribute = categoryId ? safe(get('atributo'), 48) : undefined;
  const value = attribute ? safe(get('valor'), 240) : undefined;
  let minPrice = amount(get('precioMin'));
  let maxPrice = amount(get('precioMax'));
  if (minPrice && maxPrice && Number(minPrice) > Number(maxPrice)) {
    [minPrice, maxPrice] = [maxPrice, minPrice];
  }
  return {
    page: Number.isInteger(page) && page > 1 && page <= 100_000 ? page : 1,
    sort: SORTS.find((item) => item.param === get('orden'))?.api ?? 'recent',
    q: safe(get('q'), 100),
    brandId: id('marca'),
    categoryId,
    availability: AVAILABILITY.find((item) => item.param === get('disponibilidad'))?.api,
    minPrice,
    maxPrice,
    attribute: value ? attribute : undefined,
    value,
  };
}

/** Query parameters of a filter set, without defaults. */
export function toQueryParams(filters: CatalogFilters): Record<string, string> {
  const entries: [string, string | undefined][] = [
    ['q', filters.q],
    ['categoria', filters.categoryId],
    ['marca', filters.brandId],
    ['disponibilidad', AVAILABILITY.find((item) => item.api === filters.availability)?.param],
    ['precioMin', filters.minPrice],
    ['precioMax', filters.maxPrice],
    ['atributo', filters.attribute],
    ['valor', filters.value],
    ['orden', filters.sort === 'recent' ? undefined : sortParam(filters.sort)],
    ['pagina', filters.page > 1 ? String(filters.page) : undefined],
  ];
  return Object.fromEntries(entries.filter((entry): entry is [string, string] => !!entry[1]));
}

export const sortParam = (sort: CatalogFilters['sort']) =>
  SORTS.find((item) => item.api === sort)?.param ?? SORTS[0].param;

/** `true` when the list is a narrowed or reordered view, which search engines must skip. */
export const isFiltered = (filters: CatalogFilters) =>
  Object.keys(toQueryParams({ ...filters, page: 1 })).length > 0;
