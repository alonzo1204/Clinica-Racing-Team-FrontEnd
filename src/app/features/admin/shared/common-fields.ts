import { AdminRecord } from '@api/admin/admin.models';
import { choices, Field, FormValues } from './form/fields';
import { Column, Filter } from './resource';

export const text = (value: unknown) => (typeof value === 'string' ? value : '');

export const shortDate = (value: unknown) =>
  typeof value === 'string' && value
    ? new Date(value).toLocaleString('es-PE', { dateStyle: 'medium', timeStyle: 'short' })
    : '—';

export const statusColumn: Column = { label: 'Estado', status: true, value: (r) => text(r.status) };
export const updatedColumn: Column = {
  label: 'Actualizado',
  value: (r: AdminRecord) => shortDate(r['updatedAt']),
};

export const statusFilter: Filter = {
  key: 'status',
  label: 'Estado',
  kind: 'select',
  options: choices([
    ['DRAFT', 'Borrador'],
    ['PUBLISHED', 'Publicado'],
    ['ARCHIVED', 'Archivado'],
  ]),
};

export const searchFilter: Filter = { key: 'q', label: 'Buscar', kind: 'search' };

const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export const schedule: Field[] = [
  {
    kind: 'datetime',
    key: 'publishAt',
    label: 'Visible desde',
    nullable: true,
    hint: `Hora de este dispositivo (${zone()}). Vacío: al publicar.`,
  },
  { kind: 'datetime', key: 'unpublishAt', label: 'Visible hasta', nullable: true },
];

export const zonedHint = `Hora de este dispositivo (${zone()}).`;

export const seo: Field = {
  kind: 'group',
  key: 'seo',
  label: 'SEO',
  keepEmpty: true,
  fields: [
    { kind: 'text', key: 'title', label: 'Título SEO', max: 100 },
    { kind: 'textarea', key: 'description', label: 'Descripción SEO', max: 320 },
  ],
};

export const order: Field = {
  kind: 'number',
  key: 'order',
  label: 'Orden',
  min: 0,
  max: 10000,
  integer: true,
};

export const featured: Field = { kind: 'checkbox', key: 'featured', label: 'Destacado' };

export const slug = (max: number): Field => ({
  kind: 'text',
  key: 'slug',
  label: 'Identificador en la dirección (slug)',
  max,
  createOnly: true,
  pattern: /^[a-z0-9]+(-[a-z0-9]+)*$/,
  patternHint: 'Minúsculas, números y guiones.',
  hint: 'Opcional. Si se deja vacío lo genera el servidor; después no se puede cambiar.',
});

/** Cross rule shared by everything that can be scheduled. */
export function scheduleProblem(body: FormValues): string | null {
  const { publishAt: from, unpublishAt: to } = body;
  return typeof from === 'string' && typeof to === 'string' && from >= to
    ? '«Visible hasta» debe ser posterior a «Visible desde».'
    : null;
}
