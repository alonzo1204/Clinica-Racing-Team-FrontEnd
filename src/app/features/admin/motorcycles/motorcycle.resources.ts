import { inject } from '@angular/core';
import { AdminCatalogApi } from '@api/admin/admin-catalog.api';
import {
  featured,
  schedule,
  scheduleProblem,
  searchFilter,
  seo,
  slug,
  statusColumn,
  statusFilter,
  text,
  updatedColumn,
} from '../shared/common-fields';
import { choices, Field, FormValues, YES_NO } from '../shared/form/fields';
import { Resource } from '../shared/resource';
import { models, motorcycleBrands } from '../products/catalog-refs';

const READ = ['motorcycle.read'];
const MANAGE = 'motorcycle.manage';

const SEGMENTS = choices(
  [
    'SPORT',
    'SUPERSPORT',
    'NAKED',
    'ADVENTURE',
    'TOURING',
    'SPORT_TOURING',
    'CRUISER',
    'SCOOTER',
    'OFF_ROAD',
    'DUAL_SPORT',
    'CLASSIC',
    'COMMUTER',
    'OTHER',
  ].map((value) => [value, value.replaceAll('_', ' ').toLowerCase()] as const),
);

const year = (key: string, label: string, required = true): Field => ({
  kind: 'number',
  key,
  label,
  min: 1885,
  max: 2100,
  integer: true,
  required,
});

const short = (key: string, label: string): Field => ({ kind: 'text', key, label, max: 120 });
const decimal = (key: string, label: string, max: number): Field => ({
  kind: 'number',
  key,
  label,
  min: 0,
  max,
});
const whole = (key: string, label: string, max: number): Field => ({
  kind: 'number',
  key,
  label,
  min: 0,
  max,
  integer: true,
});
const flag = (key: string, label: string): Field => ({
  kind: 'select',
  key,
  label,
  options: YES_NO,
  boolean: true,
  hint: 'Sin elegir: sin dato.',
});
const list = (key: string, label: string): Field => ({
  kind: 'tags',
  key,
  label,
  max: 32,
  maxLength: 120,
});

/** Units are the ones the contract names in each property. */
const specifications: Field = {
  kind: 'group',
  key: 'specifications',
  label: 'Ficha técnica',
  keepEmpty: true,
  fields: [
    decimal('displacementCc', 'Cilindrada (cc)', 50000),
    whole('cylinders', 'Cilindros', 48),
    short('engineConfiguration', 'Configuración del motor'),
    short('cooling', 'Refrigeración'),
    decimal('powerKw', 'Potencia (kW)', 5000),
    whole('powerRpm', 'Régimen de potencia (rpm)', 100000),
    decimal('torqueNm', 'Par (Nm)', 50000),
    whole('torqueRpm', 'Régimen de par (rpm)', 100000),
    short('fuelSystem', 'Alimentación'),
    short('fuelType', 'Combustible'),
    short('transmission', 'Transmisión'),
    whole('gears', 'Marchas', 32),
    short('finalDrive', 'Transmisión final'),
    short('clutch', 'Embrague'),
    decimal('weightKg', 'Peso (kg)', 5000),
    {
      kind: 'select',
      key: 'weightType',
      label: 'Tipo de peso',
      options: choices([
        ['DRY', 'En seco'],
        ['WET', 'Lleno'],
        ['CURB', 'En orden de marcha'],
        ['OTHER', 'Otro'],
      ]),
    },
    decimal('seatHeightMm', 'Altura del asiento (mm)', 2500),
    decimal('tankLitres', 'Depósito (litros)', 500),
    decimal('wheelbaseMm', 'Distancia entre ejes (mm)', 10000),
    short('frontSuspension', 'Suspensión delantera'),
    short('rearSuspension', 'Suspensión trasera'),
    short('frontBrakes', 'Frenos delanteros'),
    short('rearBrakes', 'Frenos traseros'),
    flag('abs', 'ABS'),
    short('frontTyre', 'Neumático delantero'),
    short('rearTyre', 'Neumático trasero'),
    flag('tractionControl', 'Control de tracción'),
    list('ridingModes', 'Modos de conducción'),
    flag('quickshifter', 'Quickshifter'),
    flag('rideByWire', 'Acelerador electrónico'),
    list('technology', 'Tecnología'),
    decimal('electricPowerKw', 'Potencia eléctrica (kW)', 5000),
    decimal('batteryKwh', 'Batería (kWh)', 2000),
    decimal('rangeKm', 'Autonomía (km)', 10000),
    {
      kind: 'list',
      key: 'extra',
      label: 'Otros datos',
      itemLabel: 'dato',
      max: 24,
      fields: [
        { kind: 'text', key: 'name', label: 'Nombre', max: 120, required: true },
        { kind: 'text', key: 'value', label: 'Valor', max: 120, required: true },
        { kind: 'text', key: 'unit', label: 'Unidad', max: 24 },
      ],
    },
  ],
};

export const modelResource: Resource = {
  path: '/admin/motocicletas/modelos',
  title: 'Modelos (catálogo técnico)',
  singular: 'modelo',
  read: READ,
  manage: MANAGE,
  endpoint: () => inject(AdminCatalogApi).models,
  name: (r) => text(r['name']),
  columns: [
    { label: 'Modelo', value: (r) => text(r['name']) },
    {
      label: 'Versión',
      value: (r) => [r['generation'], r['variant']].filter(Boolean).join(' · ') || '—',
    },
    { label: 'Años', value: (r) => `${r['yearFrom']}–${r['yearTo']}` },
    { label: 'Activo', value: (r) => (r['active'] ? 'Sí' : 'No') },
    updatedColumn,
  ],
  filters: [{ key: 'segment', label: 'Segmento', kind: 'select', options: SEGMENTS }],
  archiveNote: 'Un modelo técnico no es una moto en venta; archivarlo impide usarlo en nuevas.',
  check: (body) =>
    Number(body['yearFrom']) > Number(body['yearTo']) ? 'Revisa el rango de años.' : null,
  fields: [
    {
      kind: 'ref',
      key: 'brandId',
      label: 'Marca',
      source: motorcycleBrands,
      required: true,
      createOnly: true,
    },
    { kind: 'text', key: 'name', label: 'Modelo', max: 120, required: true, createOnly: true },
    slug(240),
    { kind: 'text', key: 'generation', label: 'Generación', max: 120, createOnly: true },
    { kind: 'text', key: 'variant', label: 'Variante', max: 120, createOnly: true },
    {
      kind: 'select',
      key: 'segment',
      label: 'Segmento',
      options: SEGMENTS,
      required: true,
      createOnly: true,
    },
    { ...year('yearFrom', 'Desde el año'), createOnly: true } as Field,
    { ...year('yearTo', 'Hasta el año'), createOnly: true } as Field,
    { kind: 'checkbox', key: 'active', label: 'Activo' },
    specifications,
  ],
};

const CONDITION = choices([
  ['NEW', 'Nueva'],
  ['USED', 'Usada'],
]);
const AVAILABILITY = choices([
  ['AVAILABLE', 'Disponible'],
  ['SOLD', 'Vendida'],
  ['UNAVAILABLE', 'No disponible'],
]);

const note = (key: string, label: string): Field => ({
  kind: 'textarea',
  key,
  label,
  max: 600,
  nullable: true,
});

export const motorcycleResource: Resource = {
  path: '/admin/motocicletas/publicaciones',
  title: 'Motocicletas en venta',
  singular: 'motocicleta',
  read: READ,
  manage: MANAGE,
  endpoint: () => inject(AdminCatalogApi).motorcycles,
  name: (r) => text(r['title']),
  columns: [
    { label: 'Título', value: (r) => text(r['title']) },
    { label: 'Código', value: (r) => text(r['code']) },
    { label: 'Año', value: (r) => String(r['modelYear']) },
    {
      label: 'Disponibilidad',
      value: (r) => AVAILABILITY.find((option) => option.value === r['availability'])?.label ?? '—',
    },
    statusColumn,
  ],
  filters: [
    searchFilter,
    statusFilter,
    { key: 'condition', label: 'Condición', kind: 'select', options: CONDITION },
    { key: 'availability', label: 'Disponibilidad', kind: 'select', options: AVAILABILITY },
  ],
  check: (body: FormValues) =>
    body['priceMode'] === 'FIXED' && body['price'] === '0.00'
      ? 'El precio fijo debe ser mayor que cero.'
      : scheduleProblem(body),
  fields: [
    {
      kind: 'ref',
      key: 'modelId',
      label: 'Modelo del catálogo',
      source: models,
      required: true,
      createOnly: true,
    },
    { kind: 'text', key: 'title', label: 'Título', max: 150, required: true },
    {
      kind: 'text',
      key: 'code',
      label: 'Código',
      max: 64,
      required: true,
      createOnly: true,
      pattern: /^[A-Z0-9][A-Z0-9._-]{0,63}$/,
      patternHint: 'Mayúsculas, números, punto, guion o guion bajo.',
    },
    slug(240),
    year('modelYear', 'Año del modelo'),
    { ...year('manufactureYear', 'Año de fabricación', false), nullable: true } as Field,
    { kind: 'select', key: 'condition', label: 'Condición', options: CONDITION, required: true },
    {
      kind: 'number',
      key: 'mileage',
      label: 'Kilometraje',
      min: 0,
      max: 10000000,
      integer: true,
      nullable: true,
    },
    {
      kind: 'group',
      key: 'details',
      label: 'Descripción',
      fields: [
        { kind: 'textarea', key: 'summary', label: 'Resumen', max: 320, required: true },
        { kind: 'textarea', key: 'description', label: 'Descripción', max: 5000, required: true },
        { kind: 'text', key: 'color', label: 'Color', max: 120, nullable: true },
        { kind: 'text', key: 'location', label: 'Ubicación', max: 120, nullable: true },
        list('features', 'Características'),
        list('accessories', 'Accesorios'),
        list('modifications', 'Modificaciones'),
        note('observations', 'Observaciones'),
        note('warranty', 'Garantía'),
        note('generalCondition', 'Estado general'),
        note('maintenanceHistory', 'Historial de mantenimiento'),
        {
          kind: 'select',
          key: 'documentationStatus',
          label: 'Documentación',
          nullable: true,
          options: choices([
            ['CURRENT', 'Al día'],
            ['PENDING', 'Pendiente'],
            ['UNDER_REVIEW', 'En revisión'],
          ]),
          hint: 'No incluyas datos personales del propietario.',
        },
        seo,
      ],
    },
    {
      kind: 'select',
      key: 'priceMode',
      label: 'Tipo de precio',
      required: true,
      options: choices([
        ['FIXED', 'Precio fijo'],
        ['CONSULT', 'A consultar'],
      ]),
    },
    {
      kind: 'money',
      key: 'price',
      label: 'Precio',
      required: true,
      nullable: true,
      visible: (v) => v['priceMode'] === 'FIXED',
    },
    {
      kind: 'text',
      key: 'currency',
      label: 'Moneda (ISO)',
      max: 3,
      required: true,
      pattern: /^[A-Z]{3}$/,
      patternHint: 'Tres letras mayúsculas, por ejemplo PEN.',
    },
    {
      kind: 'select',
      key: 'availability',
      label: 'Disponibilidad',
      options: AVAILABILITY,
      required: true,
    },
    featured,
    {
      kind: 'images',
      key: 'images',
      label: 'Fotos',
      hint: 'Para publicar se necesita una foto principal.',
      purposes: ['motorcycle'],
      slots: [
        { value: 'primary', label: 'Principal', single: true },
        { value: 'additional', label: 'Adicional' },
        { value: 'og', label: 'Redes sociales', single: true },
      ],
    },
    ...schedule,
  ],
};
