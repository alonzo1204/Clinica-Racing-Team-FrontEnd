import { inject } from '@angular/core';
import { AdminCatalogApi } from '@api/admin/admin-catalog.api';
import { AdminRecord } from '@api/admin/admin.models';
import { shortDate, statusColumn, text, zonedHint } from '../shared/common-fields';
import { choices, Field, FormValues, RefSource } from '../shared/form/fields';
import { Resource } from '../shared/resource';
import {
  banners,
  categories,
  motorcycleBrands,
  motorcycles,
  productBrands,
  products,
} from '../products/catalog-refs';

/** The backend requires exactly one of these. */
const TARGETS = [
  ['productId', 'Producto', products],
  ['motorcycleId', 'Motocicleta', motorcycles],
  ['categoryId', 'Categoría de productos', categories],
  ['productBrandId', 'Marca de productos', productBrands],
  ['motorcycleBrandId', 'Marca de motocicletas', motorcycleBrands],
] as const satisfies readonly (readonly [string, string, RefSource])[];

export function promotionProblem(body: FormValues): string | null {
  if (TARGETS.filter(([key]) => body[key]).length !== 1) {
    return 'Elige exactamente un destino para la promoción.';
  }
  if (String(body['startsAt']) >= String(body['endsAt'])) {
    return 'La finalización debe ser posterior al inicio.';
  }
  if (body['value'] === '0.00') return 'El descuento debe ser mayor que cero.';
  if (body['discountType'] === 'PERCENTAGE' && Number(body['value']) > 100) {
    return 'El porcentaje no puede superar 100.';
  }
  return null;
}

export function discountPreview(record: AdminRecord): string {
  const { discountType, value, currency } = record;
  return discountType === 'PERCENTAGE' ? `${value} %` : `${currency} ${value}`;
}

const targetFields: Field[] = TARGETS.map(([key, label, source]): Field => ({
  kind: 'ref',
  key,
  label,
  source,
  nullable: true,
}));

export const promotionResource: Resource = {
  path: '/admin/promociones',
  title: 'Promociones',
  singular: 'promoción',
  read: ['promotion.read'],
  manage: 'promotion.manage',
  endpoint: () => inject(AdminCatalogApi).promotions,
  name: (r) => text(r['name']),
  columns: [
    { label: 'Nombre', value: (r) => text(r['name']) },
    { label: 'Descuento', value: discountPreview },
    { label: 'Inicio', value: (r) => shortDate(r['startsAt']) },
    { label: 'Fin', value: (r) => shortDate(r['endsAt']) },
    statusColumn,
  ],
  check: promotionProblem,
  fields: [
    { kind: 'text', key: 'name', label: 'Nombre', max: 120, required: true },
    { kind: 'textarea', key: 'description', label: 'Descripción', max: 600, nullable: true },
    {
      kind: 'select',
      key: 'discountType',
      label: 'Tipo de descuento',
      required: true,
      options: choices([
        ['PERCENTAGE', 'Porcentaje'],
        ['FIXED_AMOUNT', 'Importe fijo'],
      ]),
    },
    {
      kind: 'money',
      key: 'value',
      label: 'Valor',
      required: true,
      hint: 'Con dos decimales. El precio final lo calcula siempre el servidor.',
    },
    {
      kind: 'text',
      key: 'currency',
      label: 'Moneda (ISO)',
      max: 3,
      required: true,
      nullable: true,
      pattern: /^[A-Z]{3}$/,
      visible: (v) => v['discountType'] === 'FIXED_AMOUNT',
    },
    {
      kind: 'datetime',
      key: 'startsAt',
      label: 'Inicio',
      required: true,
      hint: zonedHint,
    },
    { kind: 'datetime', key: 'endsAt', label: 'Finalización', required: true, hint: zonedHint },
    {
      kind: 'number',
      key: 'priority',
      label: 'Prioridad',
      min: 0,
      max: 1000,
      integer: true,
    },
    ...targetFields,
    { kind: 'ref', key: 'bannerId', label: 'Banner asociado', source: banners, nullable: true },
  ],
};
