/** Fictitious CMS responses for unit tests only. */
export const MEDIA_ID = '00000000-0000-4000-8000-000000000001';

export const settingsDto = {
  name: 'Taller de Prueba',
  description: null,
  logoId: null,
  faviconId: null,
  phones: ['+51900000001', 'no es un teléfono'],
  whatsapp: '+51900000000',
  whatsappMessage: null,
  email: null,
  address: null,
  location: null,
  hours: {},
  social: { instagram: 'https://instagram.example.test/crt', facebook: 'javascript:alert(1)' },
  seo: {},
  contact: null,
  footer: null,
};

export const serviceDto = {
  id: MEDIA_ID,
  slug: 'servicio-de-prueba',
  name: 'Servicio de prueba',
  summary: 'Resumen.',
  description: 'Descripción.',
  priceMode: 'FROM',
  price: '100.00',
  currency: 'PEN',
  images: [{ mediaId: MEDIA_ID, slot: 'primary', alt: 'Foto', url: 'https://evil.test/x' }],
  whatsappUrl: 'https://evil.test/chat',
};

export const emptyHome = {
  settings: settingsDto,
  banners: [],
  services: [],
  gallery: [],
  sections: [],
  featured: [],
};
