import { inject } from '@angular/core';
import { AdminContentApi } from '@api/admin/admin-content.api';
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
import { choices, Field, FormValues } from '../shared/form/fields';
import { Resource } from '../shared/resource';

export const PLACEMENTS = choices([
  ['HOME_HERO', 'Inicio: principal'],
  ['HOME_SECONDARY', 'Inicio: secundario'],
  ['SERVICES', 'Servicios'],
  ['PRODUCTS', 'Productos'],
  ['MOTORCYCLES', 'Motocicletas'],
  ['RAFFLES', 'Sorteos'],
]);

export const SECTIONS = choices([
  ['HOME_INTRO', 'Introducción del inicio'],
  ['ABOUT_US', 'Nosotros'],
  ['WHY_CHOOSE_US', 'Por qué elegirnos'],
  ['WORKSHOP_INTRO', 'Introducción del taller'],
  ['CONTACT_INTRO', 'Introducción de contacto'],
  ['FAQ', 'Preguntas frecuentes'],
]);

const labelOf = (options: readonly { value: string; label: string }[], value: unknown) =>
  options.find((option) => option.value === value)?.label ?? text(value);

const content = (record: AdminRecord) => (record['content'] ?? {}) as Record<string, unknown>;

const cta = (values: FormValues) =>
  ((values['content'] as FormValues | undefined)?.['cta'] ?? {}) as FormValues;

const INTERNAL_PATH = /^\/(?!\/)[a-zA-Z0-9/_-]*(#[\w-]+)?$/;

const callToAction: Field = {
  kind: 'group',
  key: 'cta',
  label: 'Botón de acción',
  fields: [
    {
      kind: 'select',
      key: 'type',
      label: 'Tipo de botón',
      options: choices([
        ['INTERNAL', 'Página del sitio'],
        ['HTTPS', 'Enlace externo'],
        ['WHATSAPP', 'WhatsApp'],
      ]),
      hint: 'Sin elegir: sin botón.',
    },
    {
      kind: 'text',
      key: 'label',
      label: 'Texto del botón',
      max: 80,
      required: true,
      visible: (v) => !!cta(v)['type'],
    },
    {
      kind: 'text',
      key: 'target',
      label: 'Destino',
      max: 512,
      required: true,
      hint: 'Ruta como /productos, o dirección https:// de un origen autorizado por el servidor.',
      visible: (v) => cta(v)['type'] === 'INTERNAL' || cta(v)['type'] === 'HTTPS',
    },
    {
      kind: 'textarea',
      key: 'message',
      label: 'Mensaje de WhatsApp',
      max: 500,
      visible: (v) => cta(v)['type'] === 'WHATSAPP',
    },
  ],
};

export function ctaProblem(body: FormValues): string | null {
  const action = (body['content'] as FormValues | undefined)?.['cta'] as FormValues | undefined;
  const target = String(action?.['target'] ?? '');
  if (action?.['type'] === 'INTERNAL' && (!INTERNAL_PATH.test(target) || target.includes('//'))) {
    return 'El destino interno debe ser una ruta del sitio, como /productos.';
  }
  if (action?.['type'] === 'HTTPS' && !target.startsWith('https://')) {
    return 'El enlace externo debe empezar por https://.';
  }
  return null;
}

const title: Field = { kind: 'text', key: 'title', label: 'Título', max: 150, required: true };
const description: Field = {
  kind: 'textarea',
  key: 'description',
  label: 'Descripción',
  max: 5000,
  required: true,
};

export const cmsResource: Resource = {
  path: '/admin/contenido/secciones',
  title: 'Secciones del sitio',
  singular: 'sección',
  read: ['cms.read'],
  manage: 'cms.manage',
  endpoint: () => inject(AdminContentApi).cms,
  name: (r) => text(content(r)['title']),
  columns: [
    { label: 'Título', value: (r) => text(content(r)['title']) },
    { label: 'Sección', value: (r) => labelOf(SECTIONS, r['key']) },
    statusColumn,
    updatedColumn,
  ],
  filters: [searchFilter, statusFilter],
  preview: true,
  check: (body) => ctaProblem(body) ?? scheduleProblem(body),
  fields: [
    {
      kind: 'select',
      key: 'key',
      label: 'Sección',
      options: SECTIONS,
      required: true,
      createOnly: true,
    },
    {
      kind: 'group',
      key: 'content',
      label: 'Texto',
      fields: [
        title,
        { kind: 'text', key: 'subtitle', label: 'Subtítulo', max: 240 },
        description,
        {
          kind: 'list',
          key: 'items',
          label: 'Puntos o preguntas',
          itemLabel: 'punto',
          max: 30,
          fields: [
            title,
            { kind: 'textarea', key: 'text', label: 'Texto', max: 1200, required: true },
          ],
        },
        callToAction,
        seo,
      ],
    },
    {
      kind: 'images',
      key: 'images',
      label: 'Imágenes',
      purposes: ['branding', 'service', 'gallery', 'banner'],
      slots: [
        { value: 'section', label: 'Sección', single: true },
        { value: 'og', label: 'Redes sociales', single: true },
      ],
    },
    order,
    ...schedule,
  ],
};

export const bannerResource: Resource = {
  path: '/admin/contenido/banners',
  title: 'Banners',
  singular: 'banner',
  read: ['banner.read'],
  manage: 'banner.manage',
  endpoint: () => inject(AdminContentApi).banners,
  name: (r) => text(content(r)['title']),
  columns: [
    { label: 'Título', value: (r) => text(content(r)['title']) },
    { label: 'Ubicación', value: (r) => labelOf(PLACEMENTS, r['placement']) },
    statusColumn,
    updatedColumn,
  ],
  filters: [
    searchFilter,
    statusFilter,
    { key: 'placement', label: 'Ubicación', kind: 'select', options: PLACEMENTS },
  ],
  preview: true,
  check: (body) => ctaProblem(body) ?? scheduleProblem(body),
  fields: [
    {
      kind: 'select',
      key: 'placement',
      label: 'Ubicación',
      options: PLACEMENTS,
      required: true,
    },
    {
      kind: 'group',
      key: 'content',
      label: 'Texto',
      fields: [
        title,
        { kind: 'text', key: 'subtitle', label: 'Subtítulo', max: 240 },
        { ...description, required: false } as Field,
        callToAction,
        seo,
      ],
    },
    {
      kind: 'images',
      key: 'images',
      label: 'Imágenes',
      hint: 'Para publicar se necesita una imagen de escritorio.',
      purposes: ['banner'],
      slots: [
        { value: 'desktop', label: 'Escritorio', single: true },
        { value: 'mobile', label: 'Móvil', single: true },
        { value: 'og', label: 'Redes sociales', single: true },
      ],
    },
    {
      kind: 'number',
      key: 'priority',
      label: 'Prioridad',
      min: 0,
      max: 10000,
      integer: true,
    },
    order,
    ...schedule,
  ],
};

const serviceContent = (values: FormValues) => (values['content'] ?? {}) as FormValues;

export const serviceResource: Resource = {
  path: '/admin/contenido/servicios',
  title: 'Servicios',
  singular: 'servicio',
  read: ['service.read'],
  manage: 'service.manage',
  endpoint: () => inject(AdminContentApi).services,
  name: (r) => text(content(r)['name']),
  columns: [
    { label: 'Nombre', value: (r) => text(content(r)['name']) },
    { label: 'Destacado', value: (r) => (r['featured'] ? 'Sí' : 'No') },
    statusColumn,
    updatedColumn,
  ],
  filters: [searchFilter, statusFilter],
  preview: true,
  check: scheduleProblem,
  fields: [
    {
      kind: 'group',
      key: 'content',
      label: 'Servicio',
      fields: [
        { kind: 'text', key: 'name', label: 'Nombre', max: 150, required: true },
        { kind: 'textarea', key: 'summary', label: 'Resumen', max: 320, required: true },
        description,
        { kind: 'text', key: 'category', label: 'Categoría', max: 100 },
        { kind: 'tags', key: 'benefits', label: 'Beneficios', max: 20, maxLength: 240 },
        {
          kind: 'select',
          key: 'priceMode',
          label: 'Precio',
          required: true,
          options: choices([
            ['FIXED', 'Precio fijo'],
            ['FROM', 'Desde'],
            ['CONSULT', 'A consultar'],
          ]),
        },
        {
          kind: 'money',
          key: 'price',
          label: 'Importe',
          required: true,
          visible: (v) => ['FIXED', 'FROM'].includes(String(serviceContent(v)['priceMode'])),
        },
        { kind: 'textarea', key: 'whatsappMessage', label: 'Mensaje de WhatsApp', max: 500 },
        seo,
      ],
    },
    slug(240),
    {
      kind: 'images',
      key: 'images',
      label: 'Imágenes',
      hint: 'Para publicar se necesita una imagen principal.',
      purposes: ['service'],
      slots: [
        { value: 'primary', label: 'Principal', single: true },
        { value: 'additional', label: 'Adicional' },
        { value: 'og', label: 'Redes sociales', single: true },
      ],
    },
    featured,
    order,
    ...schedule,
  ],
};

export const galleryResource: Resource = {
  path: '/admin/contenido/galeria',
  title: 'Galería y proyectos',
  singular: 'proyecto',
  read: ['gallery.read'],
  manage: 'gallery.manage',
  endpoint: () => inject(AdminContentApi).gallery,
  name: (r) => text(content(r)['title']),
  columns: [
    { label: 'Título', value: (r) => text(content(r)['title']) },
    { label: 'Categoría', value: (r) => text(content(r)['category']) || '—' },
    statusColumn,
    updatedColumn,
  ],
  filters: [searchFilter, statusFilter],
  preview: true,
  check: scheduleProblem,
  fields: [
    {
      kind: 'group',
      key: 'content',
      label: 'Proyecto',
      fields: [
        title,
        description,
        { kind: 'text', key: 'category', label: 'Categoría', max: 100 },
        { kind: 'text', key: 'brand', label: 'Marca de la moto', max: 80 },
        { kind: 'text', key: 'model', label: 'Modelo', max: 100 },
        { kind: 'date', key: 'projectDate', label: 'Fecha del trabajo' },
        seo,
      ],
    },
    slug(240),
    {
      kind: 'images',
      key: 'images',
      label: 'Fotos',
      hint: 'Para publicar se necesita una portada. El orden de la lista es el de la galería.',
      purposes: ['gallery'],
      slots: [
        { value: 'cover', label: 'Portada', single: true, staged: true },
        { value: 'additional', label: 'Adicional', staged: true },
        { value: 'og', label: 'Redes sociales', single: true },
      ],
    },
    featured,
    order,
    ...schedule,
  ],
};
