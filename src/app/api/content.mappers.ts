import { money, longDate, prices } from '@shared/util/format';
import { httpsUrl, isInternalPath, phoneDigits } from '@shared/util/links';
import {
  Banner,
  BusinessInfo,
  Campaign,
  ContentImage,
  Link,
  Offer,
  Project,
  ProjectImage,
  Promotion,
  Section,
  SeoFields,
  Service,
} from './content.models';
import { BannerPublic } from './generated/content/model/bannerPublic';
import { CmsPublic } from './generated/content/model/cmsPublic';
import { CommercialCard } from './generated/content/model/commercialCard';
import { GalleryPublic } from './generated/content/model/galleryPublic';
import { PublicPromotionsGet200ResponseDataItemsInner as PromotionDto } from './generated/content/model/publicPromotionsGet200ResponseDataItemsInner';
import { PublicSettings } from './generated/content/model/publicSettings';
import { ServicePublic } from './generated/content/model/servicePublic';

/**
 * The generated types describe the contract, not what actually arrives, so every value is
 * re-checked here. Invalid optional data is dropped instead of being shown.
 */
const text = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() ? value.trim() : null;

const list = <T>(value: readonly T[] | null | undefined): readonly T[] =>
  Array.isArray(value) ? value : [];

const present = <T>(value: T | null): value is T => value !== null;

const seo = (value: { title?: unknown; description?: unknown } | null | undefined): SeoFields => ({
  title: text(value?.title),
  description: text(value?.description),
});

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Maximum edge of each derivative in the backend defaults. */
const VARIANTS = { thumbnail: 320, medium: 800, large: 1600 } as const;

/** Addresses are built from the media id, so the CMS can never point an image elsewhere. */
export function image(apiBaseUrl: string, mediaId: unknown, alt: unknown): ContentImage | null {
  if (typeof mediaId !== 'string' || !UUID.test(mediaId)) return null;
  const at = (variant: string) => `${apiBaseUrl}/public/media/${mediaId}/${variant}`;
  return {
    id: mediaId,
    alt: text(alt) ?? '',
    url: at('large'),
    srcset: Object.entries(VARIANTS)
      .map(([variant, width]) => `${at(variant)} ${width}w`)
      .join(', '),
  };
}

interface ImageDto {
  mediaId: unknown;
  alt: unknown;
  slot: string;
}

const imagesIn = (base: string, images: readonly ImageDto[] | undefined, ...slots: string[]) =>
  slots
    .flatMap((slot) => list(images).filter((item) => item.slot === slot))
    .map((item) => image(base, item.mediaId, item.alt))
    .filter(present);

export function link(cta: { label?: unknown; url?: unknown } | null | undefined): Link | null {
  const label = text(cta?.label);
  const raw = text(cta?.url);
  if (!label || !raw) return null;
  if (raw.startsWith('/')) {
    return isInternalPath(raw) ? { label, url: raw, internal: true } : null;
  }
  const url = httpsUrl(raw);
  return url ? { label, url, internal: false } : null;
}

const DAYS = [
  ['mon', 'Lunes'],
  ['tue', 'Martes'],
  ['wed', 'Miércoles'],
  ['thu', 'Jueves'],
  ['fri', 'Viernes'],
  ['sat', 'Sábado'],
  ['sun', 'Domingo'],
] as const;

const NETWORKS = [
  ['facebook', 'Facebook'],
  ['instagram', 'Instagram'],
  ['youtube', 'YouTube'],
  ['tiktok', 'TikTok'],
  ['x', 'X'],
  ['linkedin', 'LinkedIn'],
] as const;

export function toBusinessInfo(dto: PublicSettings): BusinessInfo {
  const location = dto.location;
  const hasLocation =
    typeof location?.latitude === 'number' && typeof location.longitude === 'number';
  const email = text(dto.email);
  return {
    name: text(dto.name),
    description: text(dto.description),
    phones: list(dto.phones)
      .filter((phone): phone is string => phoneDigits(phone) !== null)
      .map((phone) => phone.trim()),
    whatsapp: phoneDigits(dto.whatsapp) ? text(dto.whatsapp) : null,
    whatsappMessage: text(dto.whatsappMessage),
    email: email && /^[^\s@<>?&]+@[^\s@<>?&]+\.[^\s@<>?&]+$/.test(email) ? email : null,
    address: text(dto.address),
    mapUrl: hasLocation
      ? `https://www.google.com/maps/search/?api=1&query=${location.latitude},${location.longitude}`
      : null,
    hours: DAYS.map(([key, day]) => ({
      day,
      slots: list(dto.hours?.[key])
        .filter((slot) => text(slot.open) && text(slot.close))
        .map((slot) => `${slot.open} – ${slot.close}`)
        .join(', '),
    })).filter((entry) => entry.slots),
    social: NETWORKS.map(([key, label]) => ({ label, url: httpsUrl(dto.social?.[key]) })).filter(
      (entry): entry is { label: (typeof NETWORKS)[number][1]; url: string } => entry.url !== null,
    ),
    seo: seo(dto.seo),
    contact: text(dto.contact),
    footer: text(dto.footer),
  };
}

export function toService(base: string, dto: ServicePublic): Service | null {
  const slug = text(dto.slug);
  const name = text(dto.name);
  if (!slug || !name) return null;
  const images = imagesIn(base, dto.images, 'primary', 'additional');
  const amount = dto.priceMode === 'CONSULT' ? null : money(dto.price, dto.currency);
  const whatsapp = httpsUrl(dto.whatsappUrl);
  return {
    slug,
    name,
    summary: text(dto.summary) ?? '',
    description: text(dto.description) ?? '',
    category: text(dto.category),
    benefits: list(dto.benefits).filter((item) => text(item) !== null),
    price: amount && dto.priceMode === 'FROM' ? `Desde ${amount}` : amount,
    image: images[0] ?? null,
    images,
    whatsappUrl: whatsapp?.startsWith('https://wa.me/') ? whatsapp : null,
    seo: seo(dto.seo),
  };
}

const STAGES: Record<string, string> = {
  BEFORE: 'Antes',
  AFTER: 'Después',
  PROCESS: 'Proceso',
  RESULT: 'Resultado',
};

export function toProject(base: string, dto: GalleryPublic): Project | null {
  const slug = text(dto.slug);
  const title = text(dto.title);
  if (!slug || !title) return null;
  const images: ProjectImage[] = list(dto.images).flatMap((item) => {
    const mapped = item.slot === 'og' ? null : image(base, item.mediaId, item.alt);
    const stage = 'stage' in item ? (STAGES[item.stage] ?? null) : null;
    return mapped ? [{ ...mapped, stage }] : [];
  });
  const cover = list(dto.images).find((item) => item.slot === 'cover');
  return {
    slug,
    title,
    description: text(dto.description) ?? '',
    category: text(dto.category),
    vehicle: [text(dto.brand), text(dto.model)].filter(Boolean).join(' ') || null,
    date: longDate(dto.projectDate, 'UTC'),
    cover: images.find((item) => item.id === cover?.mediaId) ?? images[0] ?? null,
    images,
    seo: seo(dto.seo),
  };
}

export function toSection(base: string, dto: CmsPublic): Section | null {
  const title = text(dto.title);
  if (!title) return null;
  return {
    key: dto.key,
    title,
    subtitle: text(dto.subtitle),
    description: text(dto.description) ?? '',
    items: list(dto.items).filter((item) => text(item.title) && text(item.text)),
    cta: link(dto.cta),
    images: imagesIn(base, dto.images, 'section'),
    seo: seo(dto.seo),
  };
}

export function toBanner(base: string, dto: BannerPublic): Banner | null {
  const title = text(dto.title);
  if (!title) return null;
  const desktop = imagesIn(base, dto.images, 'desktop')[0] ?? null;
  const mobile = imagesIn(base, dto.images, 'mobile')[0] ?? null;
  return {
    id: String(dto.id),
    placement: dto.placement,
    title,
    subtitle: text(dto.subtitle),
    description: text(dto.description),
    cta: link(dto.cta),
    desktop: desktop ?? mobile,
    mobile,
  };
}

export function toOffer(base: string, dto: CommercialCard): Offer | null {
  const title = text(dto.title);
  if (!title || (dto.kind !== 'product' && dto.kind !== 'motorcycle')) return null;
  return {
    id: String(dto.id),
    slug: text(dto.slug),
    code: text(dto.code),
    kind: dto.kind,
    available: dto.availability === 'AVAILABLE',
    title,
    ...prices(dto),
    promotion: text(dto.promotion?.name),
    image: image(base, dto.mediaId, title),
  };
}

export function toCampaign(
  dto: { name?: unknown; description?: unknown; endsAt?: unknown } | null | undefined,
): Campaign | null {
  const name = text(dto?.name);
  const endsAt = instant(dto?.endsAt);
  return name && endsAt ? { name, description: text(dto?.description), endsAt } : null;
}

const instant = (value: unknown) =>
  typeof value === 'string' && !Number.isNaN(Date.parse(value)) ? value : null;

export function toPromotion(dto: PromotionDto): Promotion | null {
  const name = text(dto.name);
  const endsAt = instant(dto.endsAt);
  // A campaign without a real end date cannot be shown as current.
  if (!name || !endsAt) return null;
  const amount = money(dto.value, dto.currency);
  const percentage = /^\d+(\.\d+)?$/.test(dto.value) ? Number(dto.value) : null;
  return {
    id: String(dto.id),
    name,
    description: text(dto.description),
    benefit:
      dto.discountType === 'PERCENTAGE'
        ? percentage === null
          ? null
          : `${percentage}% de descuento`
        : amount && `${amount} de descuento`,
    startsOn: longDate(dto.startsAt),
    endsAt,
  };
}

export const mapAll = <D, T>(items: readonly D[] | null | undefined, map: (dto: D) => T | null) =>
  list(items).map(map).filter(present);
