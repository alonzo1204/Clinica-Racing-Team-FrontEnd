import { inject } from '@angular/core';
import { AdminRafflesApi, RAFFLE_STATES } from '@api/admin/admin-raffles.api';
import { AdminRecord } from '@api/admin/admin.models';
import { seo, shortDate, slug, statusColumn, text, zonedHint } from '../shared/common-fields';
import { choices, FormValues } from '../shared/form/fields';
import { Resource } from '../shared/resource';
import { STATE_LABELS, stateLabel } from './labels';

/** Fixed by the backend once a raffle is published or has left the draft state. */
export const COMMERCIAL_FIELDS = [
  'unitPrice',
  'currency',
  'capacity',
  'publishAt',
  'opensAt',
  'closesAt',
  'drawAt',
  'timeZone',
  'ticketMode',
  'numberFrom',
  'numberTo',
  'ticketWidth',
  'blockSize',
  'refillThreshold',
  'winnerMode',
] as const;

export function raffleProblem(body: FormValues): string | null {
  const { publishAt, opensAt, closesAt, drawAt, numberFrom, numberTo, capacity } = body;
  const dates = [publishAt, opensAt, closesAt, drawAt];
  if (dates.every((date) => typeof date === 'string')) {
    const [publish, open, close, draw] = dates as string[];
    if (publish > open || open >= close || close > draw) {
      return 'Las fechas deben ir en orden: publicación, apertura, cierre y sorteo.';
    }
  }
  if (
    typeof numberFrom === 'number' &&
    typeof numberTo === 'number' &&
    typeof capacity === 'number' &&
    numberTo - numberFrom + 1 < capacity
  ) {
    return 'El rango de números no alcanza para el cupo de boletos.';
  }
  return null;
}

const incremental = (values: FormValues) => values['ticketMode'] === 'INCREMENTAL_POOL';

export const raffleResource: Resource = {
  path: '/admin/raffles',
  title: 'Sorteos',
  singular: 'sorteo',
  read: ['event.read'],
  manage: 'event.manage',
  endpoint: () => inject(AdminRafflesApi).raffles,
  name: (r) => text(r['name']),
  columns: [
    { label: 'Nombre', value: (r) => text(r['name']) },
    { label: 'Etapa', value: (r) => stateLabel(r['state']) },
    { label: 'Cierre', value: (r) => shortDate(r['closesAt']) },
    { label: 'Sorteo', value: (r) => shortDate(r['drawAt']) },
    statusColumn,
  ],
  filters: [
    {
      key: 'state',
      label: 'Etapa',
      kind: 'select',
      options: choices(RAFFLE_STATES.map((state) => [state, STATE_LABELS[state]] as const)),
    },
  ],
  frozen: (r: AdminRecord) => (r['published'] || r['state'] !== 'DRAFT' ? COMMERCIAL_FIELDS : []),
  frozenNote:
    'Precio, cupo, fechas, numeración y método ya no se pueden cambiar: el sorteo se publicó o salió de borrador.',
  links: (r) => [
    { label: 'Premios', commands: ['/admin/raffles', r.id, 'premios'] },
    { label: 'Bases', commands: ['/admin/raffles', r.id, 'bases'] },
    { label: 'Estado y ganadores', commands: ['/admin/raffles', r.id, 'estado'] },
    { label: 'Participación', commands: ['/admin/raffles', r.id, 'participacion'] },
  ],
  archiveNote:
    'Solo se admite en borrador, con ventas cerradas o cancelado. No se puede restaurar.',
  check: raffleProblem,
  fields: [
    {
      kind: 'text',
      key: 'code',
      label: 'Código interno',
      max: 64,
      required: true,
      createOnly: true,
      pattern: /^[A-Z0-9][A-Z0-9._-]*$/,
      patternHint: 'Mayúsculas, números, punto, guion y guion bajo.',
    },
    slug(160),
    { kind: 'text', key: 'name', label: 'Nombre', max: 150, required: true },
    { kind: 'textarea', key: 'summary', label: 'Resumen', max: 320, required: true },
    { kind: 'textarea', key: 'description', label: 'Descripción', max: 5000, required: true },
    {
      kind: 'images',
      key: 'images',
      label: 'Imágenes',
      hint: 'Para publicar se necesita una imagen principal.',
      purposes: ['raffle'],
      slots: [
        { value: 'primary', label: 'Principal', single: true },
        { value: 'additional', label: 'Adicional' },
        { value: 'og', label: 'Redes sociales', single: true },
      ],
    },
    { kind: 'money', key: 'unitPrice', label: 'Precio por boleto', required: true },
    {
      kind: 'text',
      key: 'currency',
      label: 'Moneda (ISO)',
      max: 3,
      required: true,
      pattern: /^[A-Z]{3}$/,
    },
    {
      kind: 'number',
      key: 'capacity',
      label: 'Cupo de boletos',
      min: 1,
      max: 2147483647,
      integer: true,
      required: true,
    },
    {
      kind: 'datetime',
      key: 'publishAt',
      label: 'Visible desde',
      required: true,
      hint: zonedHint,
    },
    { kind: 'datetime', key: 'opensAt', label: 'Abre la venta', required: true, hint: zonedHint },
    { kind: 'datetime', key: 'closesAt', label: 'Cierra la venta', required: true },
    { kind: 'datetime', key: 'drawAt', label: 'Fecha del sorteo', required: true },
    {
      kind: 'text',
      key: 'timeZone',
      label: 'Zona horaria comercial',
      max: 80,
      required: true,
      hint: 'Por ejemplo America/Lima.',
    },
    {
      kind: 'select',
      key: 'ticketMode',
      label: 'Modalidad de boletos',
      required: true,
      options: choices([
        ['INCREMENTAL_POOL', 'Bolsa incremental'],
        ['LEGACY', 'Asignación al cierre (legado)'],
      ]),
    },
    {
      kind: 'number',
      key: 'numberFrom',
      label: 'Primer número',
      min: 0,
      max: 2147483647,
      integer: true,
      required: true,
    },
    {
      kind: 'number',
      key: 'numberTo',
      label: 'Último número',
      min: 0,
      max: 2147483647,
      integer: true,
      required: true,
    },
    {
      kind: 'number',
      key: 'ticketWidth',
      label: 'Dígitos del boleto',
      min: 1,
      max: 20,
      integer: true,
      nullable: true,
    },
    {
      kind: 'number',
      key: 'blockSize',
      label: 'Tamaño de bloque',
      min: 1,
      max: 2147483647,
      integer: true,
      required: true,
      nullable: true,
      visible: incremental,
    },
    {
      kind: 'number',
      key: 'refillThreshold',
      label: 'Umbral de reposición',
      min: 0,
      max: 2147483647,
      integer: true,
      required: true,
      nullable: true,
      visible: incremental,
    },
    {
      kind: 'select',
      key: 'winnerMode',
      label: 'Cómo se elige al ganador',
      required: true,
      options: choices([
        ['INTERNAL_DRAW', 'Sorteo del sistema'],
        ['EXTERNAL_RESULT', 'Resultado externo'],
      ]),
    },
    { kind: 'url', key: 'streamUrl', label: 'Transmisión (https)', nullable: true },
    { kind: 'checkbox', key: 'featured', label: 'Destacado' },
    seo,
  ],
};
