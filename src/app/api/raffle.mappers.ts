import { longDate, money } from '@shared/util/format';
import { httpsUrl } from '@shared/util/links';
import { image } from './content.mappers';
import {
  Prize,
  Raffle,
  RAFFLE_STATES,
  RaffleResult,
  RaffleState,
  RaffleTerms,
} from './raffle.models';

/** The generated types describe the contract, not what arrives: every value is re-checked. */
type Dto = Record<string, unknown>;

const object = (value: unknown): Dto => (value && typeof value === 'object' ? (value as Dto) : {});
const list = (value: unknown): Dto[] => (Array.isArray(value) ? value.map(object) : []);
const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
const count = (value: unknown) =>
  typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : null;
const instant = (value: unknown) => (Number.isNaN(Date.parse(text(value))) ? '' : text(value));

function images(base: string, value: unknown) {
  const order = ['primary', 'additional'];
  return list(value)
    .filter((item) => order.includes(text(item['slot'])))
    .sort((a, b) => order.indexOf(text(a['slot'])) - order.indexOf(text(b['slot'])))
    .flatMap((item) => image(base, item['mediaId'], item['alt']) ?? []);
}

export function toRaffle(base: string, value: unknown): Raffle | null {
  const dto = object(value);
  const slug = text(dto['slug']);
  const state = text(dto['effectiveState']);
  const name = text(dto['name']);
  if (!/^[a-z0-9-]+$/.test(slug) || !name || !(state in RAFFLE_STATES)) return null;
  const seo = object(dto['seo']);
  const stream = text(dto['streamUrl']);
  return {
    id: text(dto['id']),
    slug,
    name,
    summary: text(dto['summary']),
    description: text(dto['description']),
    state: state as RaffleState,
    eligible: dto['eligible'] === true,
    opensAt: instant(dto['opensAt']),
    closesAt: instant(dto['closesAt']),
    drawAt: instant(dto['drawAt']),
    price: money(dto['unitPrice'], dto['currency']),
    unitPrice: text(dto['unitPrice']),
    currency: text(dto['currency']),
    capacity: count(dto['capacity']),
    winnerMode: dto['winnerMode'] === 'EXTERNAL_RESULT' ? 'EXTERNAL_RESULT' : 'INTERNAL_DRAW',
    images: images(base, dto['images']),
    streamUrl: stream ? (httpsUrl(stream) ?? null) : null,
    seo: { title: text(seo['title']) || null, description: text(seo['description']) || null },
  };
}

export function toPrizes(base: string, value: unknown): Prize[] {
  return list(value)
    .flatMap((dto) => {
      const name = text(dto['name']);
      const position = count(dto['position']);
      if (!name || position === null) return [];
      return [
        {
          id: text(dto['id']),
          position,
          name,
          description: text(dto['description']),
          deliveryConditions: text(dto['deliveryConditions']),
          referenceValue: money(dto['referenceValue'], dto['currency']),
          images: images(base, dto['images']),
        },
      ];
    })
    .sort((a, b) => a.position - b.position);
}

export function toTerms(value: unknown): RaffleTerms | null {
  const dto = object(value);
  const sections = list(dto['content'])
    .map((item) => ({ heading: text(item['heading']), body: text(item['body']) }))
    .filter((item) => item.heading && item.body);
  if (!sections.length) return null;
  return {
    id: text(dto['id']),
    title: text(dto['title']) || 'Términos y condiciones',
    version: count(dto['version']) ?? 1,
    publishedOn: longDate(dto['publishedAt']),
    sections,
  };
}

export function toResults(value: unknown): RaffleResult[] {
  return list(value).flatMap((dto) => {
    const prize = count(dto['prize']);
    const ticket = text(dto['ticket']);
    return prize && ticket ? [{ prize, ticket, drawnOn: longDate(dto['drawnAt']) }] : [];
  });
}
