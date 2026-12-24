// Fictitious CMS fixtures. They exist only inside the test stub and never ship.
import { readFileSync } from 'node:fs';

const id = (n) => `00000000-0000-4000-8000-00000000000${n}`;
const media = (n, slot, alt, stage) => ({
  mediaId: id(n),
  slot,
  alt,
  url: `/api/v1/public/media/${id(n)}/large`,
  ...(stage && { stage }),
});

const settings = {
  name: 'Taller de Prueba',
  description: 'Contenido ficticio para pruebas.',
  logoId: null,
  faviconId: null,
  phones: ['+51900000001'],
  whatsapp: '+51900000000',
  whatsappMessage: 'Hola, escribo desde la web',
  email: 'taller@example.test',
  address: 'Calle de Prueba 123',
  location: null,
  hours: { mon: [{ open: '09:00', close: '18:00' }] },
  social: { instagram: 'https://instagram.example.test/crt' },
  seo: {},
  contact: null,
  footer: null,
};
const service = {
  id: id(1),
  slug: 'servicio-de-prueba',
  name: 'Servicio de prueba',
  summary: 'Resumen ficticio.',
  description: 'Descripción ficticia del servicio.',
  benefits: ['Punto de prueba'],
  priceMode: 'CONSULT',
  images: [media(1, 'primary', 'Foto del servicio'), media(9, 'additional', 'Foto perdida')],
  whatsappUrl: null,
};
const project = {
  id: id(2),
  slug: 'proyecto-de-prueba',
  title: 'Proyecto de prueba',
  description: 'Descripción ficticia del proyecto.',
  images: [media(2, 'cover', 'Portada', 'RESULT'), media(3, 'additional', 'Detalle', 'BEFORE')],
};
const about = {
  id: id(4),
  key: 'ABOUT_US',
  title: 'Quiénes somos (prueba)',
  description: 'Historia ficticia.',
  items: [{ title: 'Misión de prueba', text: 'Texto ficticio.' }],
  images: [],
  cta: null,
};

const picture = readFileSync('public/assets/branding/logo-crt-320.webp');
const page = (items) => ({ page: 1, pageSize: 100, items });

/** Returns `false` when the path is not a public read. */
export function publicContent(res, path, send) {
  const file = path.match(/^\/public\/media\/([^/]+)\/(thumbnail|medium|large)$/);
  if (file) {
    // Media 9 is published but its file is missing.
    if (file[1] === id(9)) return send(res, 404);
    res.writeHead(200, { 'Content-Type': 'image/webp' });
    return res.end(picture);
  }
  const data = {
    '/public/settings': settings,
    '/public/home': {
      settings,
      banners: [],
      services: [service],
      gallery: [project],
      sections: [],
      featured: [],
    },
    '/public/services': page([service]),
    '/public/services/servicio-de-prueba': service,
    '/public/gallery': page([project]),
    '/public/gallery/proyecto-de-prueba': project,
    '/public/cms/ABOUT_US': about,
    '/public/promotions': page([]),
  }[path];
  return data ? send(res, 200, data) : send(res, 404);
}
