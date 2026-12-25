import { Component, computed, input } from '@angular/core';

interface Help {
  title: string;
  steps: readonly string[];
}

const PUBLISH = [
  'Pulsa «Crear», llena los campos marcados con * y guarda.',
  'Revisa que tenga su foto principal.',
  'Pulsa «Publicar». Hasta entonces no se ve en la web.',
  'Para quitarlo usa «Despublicar». «Archivar» es definitivo.',
];

/** Plain-language steps per screen. The longest matching path wins. */
const HELP: Record<string, Help> = {
  '/admin/configuracion': {
    title: 'Datos de tu negocio',
    steps: [
      'Escribe nombre, WhatsApp, teléfonos, dirección y redes.',
      'El WhatsApp es el botón que usan tus clientes para escribirte.',
      'Pulsa «Guardar cambios»: la web se actualiza.',
    ],
  },
  '/admin/contenido/banners': {
    title: 'La portada de tu web',
    steps: [
      'Sube primero la foto en «Multimedia».',
      'Crea un banner para la portada y elige la foto (horizontal se ve mejor).',
      'Pulsa «Publicar»: será el primer flyer del carrusel.',
    ],
  },
  '/admin/contenido': { title: 'Textos y secciones', steps: PUBLISH },
  '/admin/multimedia': {
    title: 'Tus fotos',
    steps: [
      'Elige para qué es la foto y súbela.',
      'Usa fotos propias, nítidas y con buena luz.',
      'Después escógela desde el producto, la moto o el sorteo.',
    ],
  },
  '/admin/catalogo/productos': { title: 'Vender un producto', steps: PUBLISH },
  '/admin/catalogo': {
    title: 'Ordenar tu catálogo',
    steps: [
      'Marcas y categorías sirven para que el cliente encuentre los productos.',
      'Créalas una sola vez y luego elígelas en cada producto.',
    ],
  },
  '/admin/motocicletas/publicaciones': { title: 'Publicar una moto', steps: PUBLISH },
  '/admin/motocicletas': {
    title: 'Modelos',
    steps: [
      'Crea el modelo una vez.',
      'Después publica cada moto en «En venta» eligiendo el modelo.',
    ],
  },
  '/admin/raffles': {
    title: 'Hacer un sorteo, en orden',
    steps: [
      'Crea el sorteo con precio, cupo, fechas y foto principal.',
      'En «Premios» añade qué se gana y en «Bases» publica las reglas.',
      'Publícalo. En «Estado y ganadores»: programa y abre la venta.',
      'Al terminar: cierra ventas, concilia, congela participantes y sortea.',
    ],
  },
  '/admin/finanzas': {
    title: 'Revisar pagos',
    steps: [
      'Abre «Bandeja de pagos».',
      'Compara el comprobante con lo que llegó a tu cuenta.',
      'Aprueba solo si el dinero está; si no, rechaza con el motivo.',
      'Si dudas, no apruebes: el pago sigue pendiente.',
    ],
  },
  '/admin/automation': {
    title: 'Tareas automáticas',
    steps: [
      'Aquí ves lo que el servidor hace solo.',
      'Normalmente no tienes que tocar nada; revisa solo si algo falló.',
    ],
  },
  '/admin/notificaciones': {
    title: 'Correos y SMS',
    steps: ['Aquí ves qué avisos salieron y cuáles fallaron.'],
  },
  '/admin/analytics': {
    title: 'Cómo te va',
    steps: ['Elige las fechas para ver visitas y consultas de tus clientes.'],
  },
  '/admin/promociones': { title: 'Crear una promoción', steps: PUBLISH },
};

@Component({
  selector: 'app-admin-help',
  template: `
    @if (help(); as item) {
      <details>
        <summary>¿Necesitas ayuda? {{ item.title }}</summary>
        <ol>
          @for (step of item.steps; track step) {
            <li>{{ step }}</li>
          }
        </ol>
      </details>
    }
  `,
  styles: `
    details {
      margin-bottom: var(--crt-space-4);
      padding-inline: var(--crt-space-4);
      border: var(--crt-border-width) solid var(--crt-border);
      border-left: 0.35rem solid var(--crt-amber);
      border-radius: var(--crt-radius-sm);
      background: var(--crt-surface-raised);
    }
    summary {
      min-height: var(--crt-target-size);
      padding-block: var(--crt-space-3);
      font-weight: 700;
      cursor: pointer;
    }
    li {
      margin-bottom: var(--crt-space-2);
    }
  `,
})
export class AdminHelp {
  readonly url = input.required<string>();
  protected readonly help = computed(() => {
    const path = this.url().split(/[?#]/)[0];
    const match = Object.keys(HELP)
      .filter((key) => path === key || path.startsWith(`${key}/`))
      .sort((a, b) => b.length - a.length)[0];
    return match ? HELP[match] : null;
  });
}
