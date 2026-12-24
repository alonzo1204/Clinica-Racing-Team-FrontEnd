import { inject } from '@angular/core';
import { AdminContentApi } from '@api/admin/admin-content.api';
import { AdminEndpoint } from '@api/admin/admin.models';
import { seo, text } from '../shared/common-fields';
import { choices, Field } from '../shared/form/fields';
import { Resource } from '../shared/resource';

const DAYS = choices([
  ['mon', 'Lunes'],
  ['tue', 'Martes'],
  ['wed', 'Miércoles'],
  ['thu', 'Jueves'],
  ['fri', 'Viernes'],
  ['sat', 'Sábado'],
  ['sun', 'Domingo'],
]);

const clock = /^([01]\d|2[0-3]):[0-5]\d$/;

const hours: Field = {
  kind: 'group',
  key: 'hours',
  label: 'Horarios',
  keepEmpty: true,
  hint: 'Un día sin tramos no se muestra en la web. Formato de 24 horas, por ejemplo 09:00.',
  fields: DAYS.map(({ value, label }): Field => ({
    kind: 'list',
    key: value,
    label,
    itemLabel: `tramo del ${label.toLowerCase()}`,
    max: 4,
    fields: ['open', 'close'].map((key): Field => ({
      kind: 'text',
      key,
      label: key === 'open' ? 'Abre' : 'Cierra',
      max: 5,
      required: true,
      pattern: clock,
      patternHint: 'Usa el formato HH:MM.',
    })),
  })),
};

function settingsEndpoint(): AdminEndpoint {
  const api = inject(AdminContentApi);
  const unsupported = () => {
    throw new Error('The business settings are a single record.');
  };
  return {
    get: () => api.settings(),
    update: (_id, body) => {
      const days = Object.entries((body as { hours?: Record<string, unknown[]> }).hours ?? {});
      const open = Object.fromEntries(days.filter(([, slots]) => slots.length));
      return api.updateSettings({ ...body, hours: open });
    },
    list: unsupported,
    create: unsupported,
    archive: unsupported,
  };
}

export const settingsResource: Resource = {
  path: '/admin/configuracion',
  singleton: true,
  title: 'Configuración comercial',
  singular: 'configuración',
  read: ['business.settings.read'],
  manage: 'business.settings.manage',
  endpoint: settingsEndpoint,
  name: (r) => text(r['name']),
  columns: [],
  check: (body) => {
    const days = Object.values((body['hours'] ?? {}) as Record<string, Record<string, string>[]>);
    const wrong = days.some((slots) =>
      slots.some(
        (slot, i) => slot['open'] >= slot['close'] || slots[i - 1]?.['close'] > slot['open'],
      ),
    );
    return wrong ? 'Revisa los horarios: los tramos deben ir en orden y sin solaparse.' : null;
  },
  fields: [
    {
      kind: 'text',
      key: 'name',
      label: 'Nombre comercial',
      max: 120,
      nullable: true,
    },
    { kind: 'textarea', key: 'description', label: 'Descripción', max: 2000, nullable: true },
    { kind: 'text', key: 'legalName', label: 'Razón social', max: 180, nullable: true },
    {
      kind: 'text',
      key: 'ruc',
      label: 'RUC',
      max: 11,
      nullable: true,
      pattern: /^\d{11}$/,
      patternHint: 'Son 11 dígitos.',
    },
    { kind: 'media', key: 'logoId', label: 'Logotipo', purpose: 'branding', nullable: true },
    { kind: 'media', key: 'faviconId', label: 'Icono', purpose: 'branding', nullable: true },
    { kind: 'phone', key: 'whatsapp', label: 'WhatsApp', nullable: true },
    {
      kind: 'textarea',
      key: 'whatsappMessage',
      label: 'Mensaje de WhatsApp',
      max: 500,
      nullable: true,
    },
    {
      kind: 'tags',
      key: 'phones',
      label: 'Teléfonos',
      max: 6,
      maxLength: 16,
      pattern: /^\+[1-9]\d{6,14}$/,
      hint: 'Uno por línea, en formato internacional (+51…).',
    },
    { kind: 'email', key: 'email', label: 'Correo', nullable: true },
    { kind: 'text', key: 'address', label: 'Dirección', max: 300, nullable: true },
    {
      kind: 'group',
      key: 'location',
      label: 'Ubicación en el mapa',
      nullable: true,
      fields: [
        { kind: 'number', key: 'latitude', label: 'Latitud', min: -90, max: 90 },
        { kind: 'number', key: 'longitude', label: 'Longitud', min: -180, max: 180 },
      ],
    },
    hours,
    {
      kind: 'group',
      key: 'social',
      label: 'Redes sociales',
      keepEmpty: true,
      fields: ['facebook', 'instagram', 'youtube', 'tiktok', 'x', 'linkedin'].map((key): Field => ({
        kind: 'url',
        key,
        label: key[0].toUpperCase() + key.slice(1),
      })),
    },
    { kind: 'textarea', key: 'contact', label: 'Texto de contacto', max: 500, nullable: true },
    { kind: 'textarea', key: 'footer', label: 'Texto del pie', max: 500, nullable: true },
    seo,
  ],
};
