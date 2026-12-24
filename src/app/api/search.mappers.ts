import { prices } from '@shared/util/format';
import { image } from './content.mappers';
import { SearchHit as HitDto } from './generated/search/model/searchHit';
import { SearchGroup, SearchHit, SearchKind, SearchTarget } from './search.models';

const text = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() ? value.trim() : null;

export const KIND_LABEL: Record<SearchKind, string> = {
  product: 'Productos',
  motorcycle: 'Motocicletas',
  service: 'Servicios',
  category: 'Categorías',
  brand: 'Marcas',
  model: 'Modelos',
};

const SLUG = /^[a-z0-9-]+$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Where a hit leads. `null`: it cannot be linked safely, so it is not shown. */
function target(kind: SearchKind, id: string, slug: string, title: string): SearchTarget | null {
  const page = (base: string) => (SLUG.test(slug) ? { path: `${base}/${slug}` } : null);
  const filtered = (path: string, name: string) =>
    UUID.test(id) ? { path, query: { [name]: id } } : null;
  switch (kind) {
    case 'product':
      return page('/productos');
    case 'motorcycle':
      return page('/motocicletas');
    case 'service':
      return page('/servicios');
    case 'category':
      return filtered('/productos', 'categoria');
    case 'model':
      return filtered('/motocicletas', 'modelo');
    // A brand may sell products, motorcycles or both: the results page offers the two lists.
    case 'brand':
      return { path: '/buscar', query: { q: title } };
  }
}

export function toSearchHit(base: string, dto: HitDto): SearchHit | null {
  const title = text(dto.title);
  const kind = dto.kind as SearchKind;
  if (!title || !Object.hasOwn(KIND_LABEL, kind)) return null;
  const id = String(dto.id);
  const slug = text(dto.slug) ?? '';
  const destination = target(kind, id, slug, title);
  if (!destination) return null;
  return {
    id,
    kind,
    slug,
    title,
    code: text(dto.code),
    ...prices(dto),
    promotion: text(dto.promotion?.name),
    availability: text(dto.availability),
    image: image(base, dto.mediaId, title),
    target: destination,
  };
}

/** Groups by domain without re-ranking: groups follow their best hit, hits keep API order. */
export function groupHits(hits: readonly SearchHit[]): SearchGroup[] {
  const groups = new Map<SearchKind, SearchHit[]>();
  for (const hit of hits) {
    const group = groups.get(hit.kind);
    if (group) group.push(hit);
    else groups.set(hit.kind, [hit]);
  }
  return [...groups].map(([kind, items]) => ({ kind, label: KIND_LABEL[kind], hits: items }));
}
