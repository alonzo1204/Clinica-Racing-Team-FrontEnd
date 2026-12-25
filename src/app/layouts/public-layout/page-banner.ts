import { Component, computed, input } from '@angular/core';

/** One flyer per section, above its list page. The page keeps its own heading. */
const BANNERS: Record<string, readonly [photo: string, line: string]> = {
  '/productos': ['race-knee', 'Todo para rodar con estilo'],
  '/motocicletas': ['moto-s1000', 'Elige la máquina que te mueve'],
  '/sorteos': ['race-yellow', 'Un boleto. Toda la emoción.'],
  '/promociones': ['exhaust', 'Precios que aceleran'],
  '/servicios': ['workshop-hands', 'Tu moto en buenas manos'],
  '/proyectos': ['engine', 'Lo que construimos se nota'],
  '/galeria': ['race-track', 'Momentos a toda velocidad'],
  '/nosotros': ['road-gravel', 'Gente que vive sobre dos ruedas'],
  '/contacto': ['road-valley', 'Hablemos de tu próxima ruta'],
};

@Component({
  selector: 'app-page-banner',
  template: `
    @if (banner(); as item) {
      <div class="banner">
        <img
          [src]="'/assets/photos/' + item[0] + '-1280.webp'"
          [srcset]="
            '/assets/photos/' +
            item[0] +
            '-640.webp 640w, /assets/photos/' +
            item[0] +
            '-1280.webp 1280w'
          "
          sizes="(min-width: 75rem) 75rem, 100vw"
          alt=""
          width="1280"
          height="400"
          decoding="async"
        />
        <p>{{ item[1] }}</p>
      </div>
    }
  `,
  styles: `
    .banner {
      position: relative;
      isolation: isolate;
      display: flex;
      align-items: flex-end;
      overflow: hidden;
      height: clamp(9rem, 20vw, 14rem);
      margin-bottom: var(--crt-space-8);
      padding: var(--crt-space-4) var(--crt-space-6);
      border-radius: var(--crt-radius-lg);
      color: var(--crt-white);
    }
    img {
      position: absolute;
      inset: 0;
      z-index: -2;
      width: 100%;
      height: 100%;
      object-fit: cover;
      animation: zoom 9s var(--crt-ease-out) both;
    }
    .banner::after {
      content: '';
      position: absolute;
      inset: 0;
      z-index: -1;
      background: linear-gradient(
        100deg,
        rgb(16 17 20 / 92%) 30%,
        rgb(196 6 15 / 35%),
        transparent
      );
    }
    p {
      max-width: 22ch;
      margin: 0;
      font: italic 900 var(--crt-text-xl) / 1.1 var(--crt-font-display);
      font-stretch: 115%;
      text-transform: uppercase;
      animation: enter 600ms var(--crt-ease-out) both;
    }
    @keyframes zoom {
      from {
        transform: scale(1.18);
      }
    }
    @keyframes enter {
      from {
        transform: translateX(-2rem);
      }
    }
  `,
})
export class PageBanner {
  readonly url = input.required<string>();
  protected readonly banner = computed(() => BANNERS[this.url().split(/[?#]/)[0]] ?? null);
}
