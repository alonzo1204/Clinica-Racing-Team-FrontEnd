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

export const PRODUCT_ID = '00000000-0000-4000-8000-000000000002';

export const productDto = {
  id: PRODUCT_ID,
  slug: 'producto-de-prueba',
  name: 'Producto de prueba',
  sku: 'TEST-001',
  summary: 'Resumen ficticio.',
  description: 'Descripción ficticia.',
  brand: { id: MEDIA_ID, name: 'Marca de prueba' },
  category: { id: MEDIA_ID, name: 'Categoría de prueba' },
  priceMode: 'FIXED',
  price: '100.00',
  effectivePrice: '80.00',
  saving: '20.00',
  promotion: null,
  currency: 'PEN',
  availability: 'AVAILABLE',
  featured: false,
  images: [{ mediaId: MEDIA_ID, slot: 'primary', alt: 'Foto', url: 'https://evil.test/x' }],
  identifiers: [{ type: 'EAN', code: '0000000000000' }],
  attributes: { material: 'Acero de prueba', desconocido: 'x' },
  fitment: 'SPECIFIC',
  compatibilities: [
    {
      manufacturerId: MEDIA_ID,
      manufacturerName: 'Fabricante de prueba',
      model: 'Modelo X',
      yearFrom: 2020,
      yearTo: 2022,
    },
  ],
  seo: {},
  url: null,
  whatsappUrl: null,
};
