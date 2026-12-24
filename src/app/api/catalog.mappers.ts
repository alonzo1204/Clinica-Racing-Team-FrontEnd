import { money } from '@shared/util/format';
import {
  AttributeDefinition,
  Brand,
  Category,
  Compatibility,
  Product,
  ProductIdentifier,
  ProductSummary,
} from './catalog.models';
import { image, mapAll } from './content.mappers';
import { ContentImage } from './content.models';
import { BrandPublic } from './generated/catalog/model/brandPublic';
import { CategoryPublic } from './generated/catalog/model/categoryPublic';
import { CommercialCard } from './generated/catalog/model/commercialCard';
import { ProductPublic } from './generated/catalog/model/productPublic';

/** As in the content mappers: the generated types are not trusted. */
const text = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() ? value.trim() : null;

const list = <T>(value: readonly T[] | null | undefined): readonly T[] =>
  Array.isArray(value) ? value : [];

const IDENTIFIERS: Record<string, string> = {
  OEM_PART_NUMBER: 'Número de parte OEM',
  MPN: 'Número de parte del fabricante',
  UPC: 'UPC',
  EAN: 'EAN',
  OTHER: 'Otro código',
};

interface PriceDto {
  price?: unknown;
  effectivePrice?: unknown;
  currency?: unknown;
}

/** A previous price exists only when the backend applied a lower one over a published price. */
function prices(dto: PriceDto) {
  const regular = money(dto.price, dto.currency);
  const effective = money(dto.effectivePrice, dto.currency);
  return {
    price: regular && (effective ?? regular),
    previousPrice: regular && effective && effective !== regular ? regular : null,
  };
}

export function toProduct(base: string, dto: ProductPublic): Product | null {
  const slug = text(dto.slug);
  const name = text(dto.name);
  const sku = text(dto.sku);
  if (!slug || !name || !sku) return null;
  const images = ['primary', 'additional']
    .flatMap((slot) => list(dto.images).filter((item) => item.slot === slot))
    .map((item) => image(base, item.mediaId, text(item.alt) ?? name))
    .filter((item): item is ContentImage => item !== null);
  const consult = dto.priceMode === 'CONSULT';
  const current = prices(consult ? {} : dto);
  const amount = text(dto.effectivePrice) ?? text(dto.price);
  return {
    id: String(dto.id),
    slug,
    name,
    sku,
    brand: text(dto.brand?.name),
    category: text(dto.category?.name),
    categoryId: text(dto.category?.id),
    ...current,
    promotion: text(dto.promotion?.name),
    available: dto.availability === 'AVAILABLE',
    image: images[0] ?? null,
    images,
    summary: text(dto.summary) ?? '',
    description: text(dto.description) ?? '',
    identifiers: mapAll(dto.identifiers, toIdentifier),
    attributes: dto.attributes && typeof dto.attributes === 'object' ? dto.attributes : {},
    universalFit: dto.fitment === 'UNIVERSAL',
    compatibilities: dto.fitment === 'SPECIFIC' ? mapAll(dto.compatibilities, toCompatibility) : [],
    offer: current.price && amount ? { amount, currency: dto.currency } : null,
    seo: { title: text(dto.seo?.title), description: text(dto.seo?.description) },
  };
}

function toIdentifier(dto: ProductPublic['identifiers'][number]): ProductIdentifier | null {
  const code = text(dto.code);
  return code
    ? { label: IDENTIFIERS[dto.type] ?? IDENTIFIERS['OTHER'], code, context: text(dto.context) }
    : null;
}

function toCompatibility(dto: ProductPublic['compatibilities'][number]): Compatibility | null {
  const manufacturer = text(dto.manufacturerName);
  const model = text(dto.model);
  if (!manufacturer || !model) return null;
  const { yearFrom, yearTo } = dto;
  return {
    manufacturer,
    model,
    generation: text(dto.generation),
    variant: text(dto.variant),
    years: yearFrom === yearTo ? `${yearFrom}` : `${yearFrom} – ${yearTo}`,
    notes: text(dto.notes),
  };
}

/** Related offers come as compact cards, without brand or category. */
export function toRelated(base: string, dto: CommercialCard): ProductSummary | null {
  const slug = text(dto.slug);
  const name = text(dto.title);
  if (!slug || !name || dto.kind !== 'product') return null;
  return {
    id: String(dto.id),
    slug,
    name,
    sku: text(dto.code),
    brand: null,
    category: null,
    ...prices(dto),
    promotion: text(dto.promotion?.name),
    available: dto.availability === 'AVAILABLE',
    image: image(base, dto.mediaId, name),
  };
}

export function toBrand(dto: BrandPublic): Brand | null {
  const name = text(dto.name);
  return name ? { id: String(dto.id), name } : null;
}

export function toCategory(dto: CategoryPublic): Category | null {
  const name = text(dto.name);
  if (!name) return null;
  return {
    id: String(dto.id),
    name,
    attributes: list(dto.attributes).flatMap((item): AttributeDefinition[] =>
      text(item.key) && text(item.name)
        ? [
            {
              key: item.key,
              name: item.name,
              unit: text(item.unit),
              type: item.type,
              options: list(item.options).filter((option) => text(option) !== null),
              filterable: item.filterable === true,
            },
          ]
        : [],
    ),
  };
}
