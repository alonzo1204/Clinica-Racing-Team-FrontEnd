import { money, prices } from '@shared/util/format';
import { image, toCampaign } from './content.mappers';
import { ContentImage } from './content.models';
import { CommercialCard } from './generated/motorcycles/model/commercialCard';
import { MotorcycleListingPublic } from './generated/motorcycles/model/motorcycleListingPublic';
import { MotorcycleSpecifications } from './generated/motorcycles/model/motorcycleSpecifications';
import { Motorcycle, MotorcycleModel, MotorcycleSummary, SpecGroup } from './motorcycle.models';
import { SEGMENTS } from './motorcycle.query';

/** As in the other mappers: the generated types are not trusted. */
const text = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() ? value.trim() : null;

const count = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;

const texts = (value: unknown): string[] =>
  Array.isArray(value) ? value.map(text).filter((item): item is string => item !== null) : [];

const format = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 2 });

/** Value in the unit the contract names; nothing is converted. `null`: not published. */
function measure(value: unknown, unit: string): string | null {
  const number = count(value);
  return number === null ? null : `${format.format(number)}${unit && ` ${unit}`}`;
}

const yesNo = (value: unknown) => (typeof value === 'boolean' ? (value ? 'Sí' : 'No') : null);

const availability = (value: unknown) =>
  value === 'AVAILABLE' || value === 'SOLD' ? value : 'UNAVAILABLE';

const WEIGHT: Record<string, string> = { DRY: 'en seco', WET: 'lleno', CURB: 'en orden de marcha' };

const DOCUMENTATION: Record<string, string> = {
  CURRENT: 'Al día',
  PENDING: 'Pendiente',
  UNDER_REVIEW: 'En revisión',
};

type Entry = readonly [string, string | null];

const facts = (entries: readonly Entry[]) =>
  entries.flatMap(([name, value]) => (value === null ? [] : [{ name, value }]));

export function toSpecGroups(spec: MotorcycleSpecifications | null | undefined): SpecGroup[] {
  const s = spec ?? {};
  const weight = WEIGHT[s.weightType ?? ''];
  const groups: [string, Entry[]][] = [
    [
      'Motor',
      [
        ['Cilindrada', measure(s.displacementCc, 'cc')],
        ['Cilindros', measure(s.cylinders, '')],
        ['Configuración', text(s.engineConfiguration)],
        ['Refrigeración', text(s.cooling)],
        ['Alimentación', text(s.fuelSystem)],
        ['Combustible', text(s.fuelType)],
      ],
    ],
    [
      'Rendimiento',
      [
        ['Potencia', measure(s.powerKw, 'kW')],
        ['Régimen de potencia', measure(s.powerRpm, 'rpm')],
        ['Torque', measure(s.torqueNm, 'Nm')],
        ['Régimen de torque', measure(s.torqueRpm, 'rpm')],
        ['Potencia eléctrica', measure(s.electricPowerKw, 'kW')],
        ['Batería', measure(s.batteryKwh, 'kWh')],
        ['Autonomía', measure(s.rangeKm, 'km')],
      ],
    ],
    [
      'Transmisión',
      [
        ['Transmisión', text(s.transmission)],
        ['Marchas', measure(s.gears, '')],
        ['Transmisión final', text(s.finalDrive)],
        ['Embrague', text(s.clutch)],
      ],
    ],
    [
      'Chasis y neumáticos',
      [
        ['Neumático delantero', text(s.frontTyre)],
        ['Neumático trasero', text(s.rearTyre)],
      ],
    ],
    [
      'Suspensión',
      [
        ['Delantera', text(s.frontSuspension)],
        ['Trasera', text(s.rearSuspension)],
      ],
    ],
    [
      'Frenos',
      [
        ['Delanteros', text(s.frontBrakes)],
        ['Traseros', text(s.rearBrakes)],
        ['ABS', yesNo(s.abs)],
      ],
    ],
    [
      'Dimensiones',
      [
        [weight ? `Peso (${weight})` : 'Peso', measure(s.weightKg, 'kg')],
        ['Altura del asiento', measure(s.seatHeightMm, 'mm')],
        ['Distancia entre ejes', measure(s.wheelbaseMm, 'mm')],
        ['Tanque', measure(s.tankLitres, 'L')],
      ],
    ],
    [
      'Electrónica',
      [
        ['Control de tracción', yesNo(s.tractionControl)],
        ['Quickshifter', yesNo(s.quickshifter)],
        ['Acelerador electrónico', yesNo(s.rideByWire)],
        ['Modos de conducción', texts(s.ridingModes).join(', ') || null],
        ['Tecnología', texts(s.technology).join(', ') || null],
      ],
    ],
    [
      'Otros datos',
      (Array.isArray(s.extra) ? s.extra : []).flatMap((item): Entry[] => {
        const name = text(item.name);
        const raw: unknown = item.value;
        const value = yesNo(raw) ?? text(raw) ?? measure(raw, '');
        const unit = text(item.unit);
        return name && value !== null ? [[name, unit ? `${value} ${unit}` : value]] : [];
      }),
    ],
  ];
  return groups
    .map(([name, entries]) => ({ name, items: facts(entries) }))
    .filter((group) => group.items.length);
}

export function toMotorcycle(base: string, dto: MotorcycleListingPublic): Motorcycle | null {
  const slug = text(dto.slug);
  const title = text(dto.title);
  const brand = text(dto.brand?.name);
  const model = text(dto.model?.name);
  const year = count(dto.modelYear);
  const condition = dto.condition === 'NEW' || dto.condition === 'USED' ? dto.condition : null;
  if (!slug || !title || !brand || !model || year === null || !condition) return null;

  const photo = (item: MotorcycleListingPublic['images'][number]) =>
    image(base, item.mediaId, text(item.alt) ?? title);
  const published = Array.isArray(dto.images) ? dto.images : [];
  const images = ['primary', 'additional']
    .flatMap((slot) => published.filter((item) => item.slot === slot))
    .map(photo)
    .filter((item): item is ContentImage => item !== null);
  const share = published.find((item) => item.slot === 'og');

  const details = dto.details ?? { summary: '', description: '' };
  const consult = dto.priceMode === 'CONSULT';
  const current = prices(consult ? {} : dto);
  const amount = text(dto.effectivePrice) ?? text(dto.price);
  const mileage = count(dto.mileage);
  const displacement = count(dto.specifications?.displacementCc);
  const manufactured = count(dto.manufactureYear);
  const color = text(details.color);

  return {
    id: String(dto.id),
    slug,
    title,
    code: text(dto.code),
    brand,
    model,
    variant: text(dto.model.variant),
    generation: text(dto.model.generation),
    segment: SEGMENTS.find((item) => item.api === dto.model.segment)?.label ?? null,
    year,
    condition,
    displacement: measure(displacement, 'cc'),
    mileage: measure(mileage, 'km'),
    ...current,
    promotion: text(dto.promotion?.name),
    campaign: current.previousPrice ? toCampaign(dto.promotion) : null,
    availability: availability(dto.availability),
    image: images[0] ?? null,
    images,
    shareImage: share ? photo(share) : (images[0] ?? null),
    summary: text(details.summary) ?? '',
    description: text(details.description) ?? '',
    facts: facts([
      ['Año de fabricación', manufactured === null ? null : String(manufactured)],
      ['Color', color],
      ['Ubicación', text(details.location)],
      ['Estado general', text(details.generalCondition)],
      ['Documentación', DOCUMENTATION[details.documentationStatus ?? ''] ?? null],
      ['Garantía', text(details.warranty)],
      ['Mantenimiento', text(details.maintenanceHistory)],
      ['Modificaciones', texts(details.modifications).join(', ') || null],
      ['Observaciones', text(details.observations)],
    ]),
    equipment: [...texts(details.features), ...texts(details.accessories)],
    specifications: toSpecGroups(dto.specifications),
    data: {
      offer:
        current.price && amount && money(amount, dto.currency)
          ? { amount, currency: dto.currency }
          : null,
      mileageKm: mileage,
      displacementCc: displacement,
      manufactureYear: manufactured,
      color,
    },
    seo: { title: text(details.seo?.title), description: text(details.seo?.description) },
  };
}

/** Related offers come as compact cards: no brand, year or mileage. */
export function toRelated(base: string, dto: CommercialCard): MotorcycleSummary | null {
  const slug = text(dto.slug);
  const title = text(dto.title);
  if (!slug || !title || dto.kind !== 'motorcycle') return null;
  return {
    id: String(dto.id),
    slug,
    title,
    code: text(dto.code),
    brand: null,
    model: null,
    variant: null,
    year: null,
    condition: null,
    displacement: null,
    mileage: null,
    ...prices(dto),
    promotion: text(dto.promotion?.name),
    availability: availability(dto.availability),
    image: image(base, dto.mediaId, title),
  };
}

export function toBrand(dto: { id: unknown; name: unknown }) {
  const name = text(dto.name);
  return name ? { id: String(dto.id), name } : null;
}

export function toModel(dto: {
  id: unknown;
  brandId: unknown;
  name: unknown;
  variant?: unknown;
  generation?: unknown;
}): MotorcycleModel | null {
  const name = text(dto.name);
  if (!name) return null;
  const generation = text(dto.generation);
  const label = [name, text(dto.variant), generation && `(${generation})`].filter(Boolean);
  return { id: String(dto.id), brandId: String(dto.brandId), label: label.join(' ') };
}

export function toSegment(dto: { segment: unknown }) {
  const found = SEGMENTS.find((item) => item.api === dto.segment);
  return found ? { value: found.param, label: found.label } : null;
}
