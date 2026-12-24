/**
 * Showroom filters and their URL form. Only the filters of `GET /public/motorcycles` exist, and
 * anything the API would reject is dropped instead of reaching it.
 */
export const PAGE_SIZE = 12;

export const SEGMENTS = [
  { param: 'deportiva', api: 'SPORT', label: 'Deportiva' },
  { param: 'superdeportiva', api: 'SUPERSPORT', label: 'Superdeportiva' },
  { param: 'naked', api: 'NAKED', label: 'Naked' },
  { param: 'aventura', api: 'ADVENTURE', label: 'Aventura' },
  { param: 'touring', api: 'TOURING', label: 'Touring' },
  { param: 'sport-touring', api: 'SPORT_TOURING', label: 'Sport touring' },
  { param: 'custom', api: 'CRUISER', label: 'Custom' },
  { param: 'scooter', api: 'SCOOTER', label: 'Scooter' },
  { param: 'off-road', api: 'OFF_ROAD', label: 'Off road' },
  { param: 'doble-proposito', api: 'DUAL_SPORT', label: 'Doble propósito' },
  { param: 'clasica', api: 'CLASSIC', label: 'Clásica' },
  { param: 'urbana', api: 'COMMUTER', label: 'Urbana' },
  { param: 'otra', api: 'OTHER', label: 'Otra' },
] as const;

export const CONDITIONS = [
  { param: 'nueva', api: 'NEW', label: 'Nuevas' },
  { param: 'usada', api: 'USED', label: 'Usadas' },
] as const;

export const AVAILABILITY = [
  { param: 'disponible', api: 'AVAILABLE', label: 'Disponible' },
  { param: 'vendida', api: 'SOLD', label: 'Vendida' },
  { param: 'no-disponible', api: 'UNAVAILABLE', label: 'No disponible' },
] as const;

export const SORTS = [
  { param: 'recientes', api: 'recent', label: 'Más recientes' },
  { param: 'precio-asc', api: 'priceAsc', label: 'Precio: menor a mayor' },
  { param: 'precio-desc', api: 'priceDesc', label: 'Precio: mayor a menor' },
  { param: 'anio-desc', api: 'yearDesc', label: 'Año: más nuevo' },
  { param: 'anio-asc', api: 'yearAsc', label: 'Año: más antiguo' },
  { param: 'km-asc', api: 'mileageAsc', label: 'Kilometraje: menor' },
  { param: 'km-desc', api: 'mileageDesc', label: 'Kilometraje: mayor' },
] as const;

export interface ShowroomFilters {
  readonly page: number;
  readonly sort: (typeof SORTS)[number]['api'];
  readonly q?: string;
  readonly brandId?: string;
  readonly modelId?: string;
  readonly segment?: (typeof SEGMENTS)[number]['api'];
  readonly condition?: (typeof CONDITIONS)[number]['api'];
  readonly availability?: (typeof AVAILABILITY)[number]['api'];
  readonly minYear?: string;
  readonly maxYear?: string;
  readonly minCc?: string;
  readonly maxCc?: string;
  readonly minMileage?: string;
  readonly maxMileage?: string;
  readonly minPrice?: string;
  readonly maxPrice?: string;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** The API rejects markup, e-mail addresses and anything that looks like a private number. */
const REJECTED =
  /[<>@]|\b(?:dni|vin|chasis\s*(?:nro|n°)|n[uú]mero de motor)\b|\b[a-hj-npr-z0-9]{17}\b|\b\d{8,}\b/i;

function search(value: string | null): string | undefined {
  const trimmed = value?.trim();
  return trimmed && trimmed.length <= 100 && !REJECTED.test(trimmed) ? trimmed : undefined;
}

/** The API wants exactly two decimals. */
function amount(value: string | null): string | undefined {
  const match = /^(\d{1,12})(?:[.,](\d{1,2}))?$/.exec(value?.trim() ?? '');
  return match ? `${Number(match[1])}.${(match[2] ?? '').padEnd(2, '0')}` : undefined;
}

function whole(value: string | null, min: number, max: number): string | undefined {
  const text = value?.trim() ?? '';
  const number = Number(text);
  return /^\d{1,8}$/.test(text) && number >= min && number <= max ? String(number) : undefined;
}

/** A reversed range is a 400 in the API. */
function range(min?: string, max?: string): [string | undefined, string | undefined] {
  return min && max && Number(min) > Number(max) ? [max, min] : [min, max];
}

export function readFilters(get: (name: string) => string | null): ShowroomFilters {
  const id = (name: string) => {
    const value = get(name);
    return value && UUID.test(value) ? value : undefined;
  };
  const choice = <A>(list: readonly { param: string; api: A }[], name: string) =>
    list.find((item) => item.param === get(name))?.api;
  const page = Number(get('pagina'));
  const [minYear, maxYear] = range(
    whole(get('anioMin'), 1885, 2100),
    whole(get('anioMax'), 1885, 2100),
  );
  const [minCc, maxCc] = range(whole(get('ccMin'), 0, 50_000), whole(get('ccMax'), 0, 50_000));
  const [minMileage, maxMileage] = range(
    whole(get('kmMin'), 0, 10_000_000),
    whole(get('kmMax'), 0, 10_000_000),
  );
  const [minPrice, maxPrice] = range(amount(get('precioMin')), amount(get('precioMax')));
  return {
    page: Number.isInteger(page) && page > 1 && page <= 100_000 ? page : 1,
    sort: choice(SORTS, 'orden') ?? 'recent',
    q: search(get('q')),
    brandId: id('marca'),
    modelId: id('modelo'),
    segment: choice(SEGMENTS, 'segmento'),
    condition: choice(CONDITIONS, 'condicion'),
    availability: choice(AVAILABILITY, 'disponibilidad'),
    minYear,
    maxYear,
    minCc,
    maxCc,
    minMileage,
    maxMileage,
    minPrice,
    maxPrice,
  };
}

/** Query parameters of a filter set, without defaults. */
export function toQueryParams(filters: ShowroomFilters): Record<string, string> {
  const param = <A>(list: readonly { param: string; api: A }[], value: A) =>
    list.find((item) => item.api === value)?.param;
  const entries: [string, string | undefined][] = [
    ['q', filters.q],
    ['condicion', param(CONDITIONS, filters.condition)],
    ['marca', filters.brandId],
    ['modelo', filters.modelId],
    ['segmento', param(SEGMENTS, filters.segment)],
    ['disponibilidad', param(AVAILABILITY, filters.availability)],
    ['anioMin', filters.minYear],
    ['anioMax', filters.maxYear],
    ['ccMin', filters.minCc],
    ['ccMax', filters.maxCc],
    ['kmMin', filters.minMileage],
    ['kmMax', filters.maxMileage],
    ['precioMin', filters.minPrice],
    ['precioMax', filters.maxPrice],
    ['orden', filters.sort === 'recent' ? undefined : sortParam(filters.sort)],
    ['pagina', filters.page > 1 ? String(filters.page) : undefined],
  ];
  return Object.fromEntries(entries.filter((entry): entry is [string, string] => !!entry[1]));
}

export const sortParam = (sort: ShowroomFilters['sort']) =>
  SORTS.find((item) => item.api === sort)?.param ?? SORTS[0].param;

/** `true` when the list is a narrowed or reordered view, which search engines must skip. */
export const isFiltered = (filters: ShowroomFilters) =>
  Object.keys(toQueryParams({ ...filters, page: 1 })).length > 0;
