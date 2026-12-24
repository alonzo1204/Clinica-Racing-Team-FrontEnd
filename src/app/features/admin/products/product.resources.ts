import { inject, runInInjectionContext } from '@angular/core';
import { map } from 'rxjs';
import { AdminCatalogApi } from '@api/admin/admin-catalog.api';
import { AdminRecord } from '@api/admin/admin.models';
import {
  featured,
  order,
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
import { categories, inContext, motorcycleBrands, productBrands } from './catalog-refs';

const READ = ['catalog.read', 'catalog.manage'];
const MANAGE = 'catalog.manage';

const name: Field = { kind: 'text', key: 'name', label: 'Nombre', max: 150, required: true };
const description: Field = {
  kind: 'textarea',
  key: 'description',
  label: 'Descripción',
  max: 2000,
  nullable: true,
};

const nameColumn = { label: 'Nombre', value: (r: AdminRecord) => text(r['name']) };

export const brandResource: Resource = {
  path: '/admin/catalogo/marcas',
  title: 'Marcas',
  singular: 'marca',
  read: READ,
  manage: MANAGE,
  endpoint: () => inject(AdminCatalogApi).brands,
  name: (r) => text(r['name']),
  columns: [nameColumn, { label: 'Uso', value: (r) => text(r['classification']) }, updatedColumn],
  archiveNote: 'El servidor lo impide si la marca está en uso.',
  fields: [
    name,
    slug(120),
    {
      kind: 'select',
      key: 'classification',
      label: 'Se usa en',
      required: true,
      options: choices([
        ['PRODUCT', 'Productos'],
        ['MOTORCYCLE', 'Motocicletas'],
        ['BOTH', 'Productos y motocicletas'],
      ]),
    },
    description,
    { kind: 'url', key: 'website', label: 'Sitio web', nullable: true },
    { kind: 'media', key: 'logoId', label: 'Logotipo', purpose: 'branding', nullable: true },
  ],
};

export const categoryResource: Resource = {
  path: '/admin/catalogo/categorias',
  title: 'Categorías',
  singular: 'categoría',
  read: READ,
  manage: MANAGE,
  endpoint: () => inject(AdminCatalogApi).categories,
  name: (r) => text(r['name']),
  columns: [
    nameColumn,
    { label: 'Subcategoría', value: (r) => (r['parentId'] ? 'Sí' : 'No') },
    { label: 'Activa', value: (r) => (r['active'] ? 'Sí' : 'No') },
    updatedColumn,
  ],
  archiveNote: 'El servidor lo impide si tiene subcategorías o productos.',
  fields: [
    name,
    slug(120),
    {
      kind: 'ref',
      key: 'parentId',
      label: 'Categoría superior',
      source: categories,
      nullable: true,
      hint: 'El servidor rechaza jerarquías circulares.',
    },
    description,
    { kind: 'media', key: 'imageId', label: 'Imagen', purpose: 'product', nullable: true },
    {
      kind: 'media',
      key: 'seoImageId',
      label: 'Imagen social',
      purpose: 'product',
      nullable: true,
    },
    order,
    { kind: 'checkbox', key: 'active', label: 'Activa (visible en la web)' },
    seo,
  ],
};

const ATTRIBUTE_TYPES = choices([
  ['TEXT', 'Texto'],
  ['NUMBER', 'Número'],
  ['BOOLEAN', 'Sí o no'],
  ['SELECT', 'Una opción'],
  ['MULTI_SELECT', 'Varias opciones'],
]);
const hasOptions = (v: FormValues) => String(v['type']).includes('SELECT');

export const attributeResource: Resource = {
  path: '/admin/catalogo/atributos',
  title: 'Atributos de categoría',
  singular: 'atributo',
  read: READ,
  manage: MANAGE,
  endpoint: () => inject(AdminCatalogApi).attributes,
  name: (r) => text(r['name']),
  columns: [
    nameColumn,
    { label: 'Clave', value: (r) => text(r['key']) },
    { label: 'Tipo', value: (r) => text(r['type']) },
    { label: 'Obligatorio', value: (r) => (r['required'] ? 'Sí' : 'No') },
  ],
  archiveNote: 'El servidor lo impide si algún producto ya tiene un valor.',
  check: (body) =>
    String(body['type']).includes('SELECT') && !(body['options'] as string[] | undefined)?.length
      ? 'Indica al menos una opción.'
      : null,
  fields: [
    {
      kind: 'ref',
      key: 'categoryId',
      label: 'Categoría',
      source: categories,
      required: true,
      createOnly: true,
    },
    name,
    {
      kind: 'text',
      key: 'key',
      label: 'Clave interna',
      max: 48,
      required: true,
      createOnly: true,
    },
    { kind: 'select', key: 'type', label: 'Tipo', options: ATTRIBUTE_TYPES, required: true },
    { kind: 'text', key: 'unit', label: 'Unidad', max: 24, nullable: true },
    {
      kind: 'tags',
      key: 'options',
      label: 'Opciones',
      max: 100,
      maxLength: 80,
      visible: hasOptions,
    },
    { kind: 'checkbox', key: 'required', label: 'Obligatorio' },
    { kind: 'checkbox', key: 'filterable', label: 'Sirve de filtro' },
    order,
  ],
};

/** Attribute definitions of one category as form fields. */
function attributeFields(categoryId: string) {
  return inContext((injector) =>
    runInInjectionContext(injector, () => inject(AdminCatalogApi))
      .attributes.list({ page: 1, pageSize: 100, filters: { categoryId } })
      .pipe(map(({ items }) => items.filter((item) => !item.archivedAt).map(toAttributeField))),
  );
}

export function toAttributeField(definition: AdminRecord): Field {
  const unit = text(definition['unit']);
  const base = {
    key: text(definition['key']),
    label: unit ? `${text(definition['name'])} (${unit})` : text(definition['name']),
    required: definition['required'] === true,
  };
  const options = ((definition['options'] ?? []) as string[]).map((value) => ({
    value,
    label: value,
  }));
  switch (definition['type']) {
    case 'NUMBER':
      return { ...base, kind: 'number', min: -1e12, max: 1e12 };
    case 'BOOLEAN':
      return { ...base, kind: 'select', options: YES_NO, boolean: true };
    case 'SELECT':
      return { ...base, kind: 'select', options };
    case 'MULTI_SELECT':
      return { ...base, kind: 'checks', options };
    default:
      return { ...base, kind: 'text', max: 240 };
  }
}

const AVAILABILITY = choices([
  ['AVAILABLE', 'Disponible'],
  ['OUT_OF_STOCK', 'Agotado'],
]);

const identifierNeedsMaker = (type: unknown) => type === 'MPN' || type === 'OEM_PART_NUMBER';

export function productProblem(body: FormValues): string | null {
  if (body['priceMode'] === 'FIXED' && body['price'] === '0.00') {
    return 'El precio fijo debe ser mayor que cero.';
  }
  const fits = (body['compatibilities'] ?? []) as { yearFrom: number; yearTo: number }[];
  if ((body['fitment'] === 'SPECIFIC') !== fits.length > 0) {
    return 'La compatibilidad «específica» necesita al menos una moto, y las demás ninguna.';
  }
  if (fits.some((fit) => fit.yearFrom > fit.yearTo)) return 'Revisa los años de compatibilidad.';
  const codes = (body['identifiers'] ?? []) as { type: string; manufacturerId?: string }[];
  if (codes.some((code) => identifierNeedsMaker(code.type) !== !!code.manufacturerId)) {
    return 'Los códigos MPN y OEM necesitan fabricante; los demás no lo admiten.';
  }
  return scheduleProblem(body);
}

export const productResource: Resource = {
  path: '/admin/catalogo/productos',
  title: 'Productos',
  singular: 'producto',
  read: READ,
  manage: MANAGE,
  endpoint: () => inject(AdminCatalogApi).products,
  name: (r) => text(r['name']),
  columns: [
    nameColumn,
    { label: 'SKU', value: (r) => text(r['sku']) },
    {
      label: 'Precio',
      value: (r) => (r['price'] ? `${r['currency']} ${r['price']}` : 'A consultar'),
    },
    {
      label: 'Disponibilidad',
      value: (r) => (r['availability'] === 'AVAILABLE' ? 'Disponible' : 'Agotado'),
    },
    statusColumn,
  ],
  filters: [
    searchFilter,
    statusFilter,
    { key: 'availability', label: 'Disponibilidad', kind: 'select', options: AVAILABILITY },
  ],
  check: productProblem,
  fields: [
    name,
    slug(120),
    { kind: 'text', key: 'sku', label: 'SKU', max: 64, required: true },
    { kind: 'ref', key: 'brandId', label: 'Marca', source: productBrands, required: true },
    { kind: 'ref', key: 'categoryId', label: 'Categoría', source: categories, required: true },
    { kind: 'textarea', key: 'summary', label: 'Resumen', max: 320, required: true },
    { kind: 'textarea', key: 'description', label: 'Descripción', max: 5000, required: true },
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
      purposes: ['product'],
      slots: [
        { value: 'primary', label: 'Principal', single: true },
        { value: 'additional', label: 'Adicional' },
        { value: 'og', label: 'Redes sociales', single: true },
      ],
    },
    {
      kind: 'list',
      key: 'identifiers',
      label: 'Códigos',
      itemLabel: 'código',
      max: 64,
      fields: [
        {
          kind: 'select',
          key: 'type',
          label: 'Tipo',
          required: true,
          options: choices([
            ['OEM_PART_NUMBER', 'Número de parte OEM'],
            ['MPN', 'MPN'],
            ['UPC', 'UPC (12 dígitos)'],
            ['EAN', 'EAN (8 o 13 dígitos)'],
            ['OTHER', 'Otro'],
          ]),
        },
        { kind: 'text', key: 'code', label: 'Código', max: 100, required: true },
        { kind: 'ref', key: 'manufacturerId', label: 'Fabricante', source: productBrands },
        { kind: 'text', key: 'context', label: 'Contexto', max: 100 },
      ],
    },
    {
      kind: 'attributes',
      key: 'attributes',
      label: 'Atributos',
      dependsOn: 'categoryId',
      definitions: attributeFields,
    },
    {
      kind: 'select',
      key: 'fitment',
      label: 'Compatibilidad',
      required: true,
      options: choices([
        ['UNSPECIFIED', 'Sin especificar'],
        ['UNIVERSAL', 'Universal'],
        ['SPECIFIC', 'Motos específicas'],
      ]),
    },
    {
      kind: 'list',
      key: 'compatibilities',
      label: 'Motos compatibles',
      itemLabel: 'moto',
      max: 100,
      hint: 'Solo para «Motos específicas».',
      fields: [
        {
          kind: 'ref',
          key: 'manufacturerId',
          label: 'Marca de la moto',
          source: motorcycleBrands,
          required: true,
        },
        { kind: 'text', key: 'model', label: 'Modelo', max: 100, required: true },
        { kind: 'text', key: 'generation', label: 'Generación', max: 100 },
        { kind: 'text', key: 'variant', label: 'Variante', max: 100 },
        {
          kind: 'number',
          key: 'yearFrom',
          label: 'Desde el año',
          min: 1885,
          max: 2100,
          integer: true,
          required: true,
        },
        {
          kind: 'number',
          key: 'yearTo',
          label: 'Hasta el año',
          min: 1885,
          max: 2100,
          integer: true,
          required: true,
        },
        { kind: 'textarea', key: 'notes', label: 'Notas', max: 500 },
      ],
    },
    ...schedule,
    seo,
  ],
};
