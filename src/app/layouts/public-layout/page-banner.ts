import { Component, computed, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

interface Banner {
  photos: readonly string[];
  title: string;
  text: string;
  action: readonly [label: string, path: string];
}

const banner = (
  photos: string,
  title: string,
  text: string,
  label: string,
  path: string,
): Banner => ({ photos: photos.split(' '), title, text, action: [label, path] });

/** One large flyer per section, above its list page. The page keeps its own heading. */
const BANNERS: Record<string, Banner> = {
  '/productos': banner(
    'helmet gloves boots',
    'Equípate como piloto',
    'Cascos, guantes, botas y repuestos.',
    'Cazar ofertas',
    '/promociones',
  ),
  '/motocicletas': banner(
    'moto-s1000 moto-r6 moto-ducati',
    'Elige tu máquina',
    'Nuevas y usadas, revisadas en taller.',
    'Coordinar una visita',
    '/contacto',
  ),
  '/sorteos': banner(
    'race-yellow moto-cbr helmet',
    'Un boleto. Toda la emoción.',
    'Elige el premio, paga y sigue tu boleto.',
    'Revisar mi compra',
    '/seguimiento',
  ),
  '/promociones': banner(
    'exhaust tires jacket',
    'Precios que aceleran',
    'Aprovecha antes de que termine la campaña.',
    'Recorrer el catálogo',
    '/productos',
  ),
  '/servicios': banner(
    'workshop-hands brake-front engine-classic',
    'Tu moto en buenas manos',
    'Diagnóstico claro antes de trabajar.',
    'Pedir una cita',
    '/contacto',
  ),
  '/proyectos': banner(
    'engine-classic moto-classic race-knee',
    'Lo que armamos se nota',
    'Preparaciones, restauraciones y puestas a punto.',
    'Abrir la galería',
    '/galeria',
  ),
  '/galeria': banner(
    'race-track race-side road-gravel',
    'A toda velocidad',
    'Pista, taller y ruta en imágenes.',
    'Conocer al equipo',
    '/nosotros',
  ),
  '/nosotros': banner(
    'road-gravel workshop-hands race-side',
    'Vivimos en dos ruedas',
    'El equipo detrás de cada trabajo.',
    'Visitar el taller',
    '/contacto',
  ),
  '/contacto': banner(
    'road-valley road-gravel moto-bmw-r',
    'Hablemos de tu ruta',
    'Escríbenos o pasa por el taller.',
    'Explorar el taller',
    '/servicios',
  ),
  '/seguimiento': banner(
    'race-knee race-yellow race-track',
    'Sigue tu boleto',
    'Consulta el estado de tu compra con tu código.',
    'Mirar premios',
    '/sorteos',
  ),
};

@Component({
  selector: 'app-page-banner',
  imports: [RouterLink],
  template: `
    @if (current(); as item) {
      <div class="banner" [class.is-paused]="paused()">
        @for (photo of item.photos; track photo; let i = $index) {
          <img
            [src]="'/assets/photos/' + photo + '-1280.webp'"
            [srcset]="
              '/assets/photos/' +
              photo +
              '-640.webp 640w, /assets/photos/' +
              photo +
              '-1280.webp 1280w'
            "
            sizes="100vw"
            alt=""
            width="1280"
            height="540"
            decoding="async"
            [style.animation-delay.s]="i * 5"
          />
        }
        <div class="copy">
          <p class="title">{{ item.title }}</p>
          <p>{{ item.text }}</p>
          <a [routerLink]="item.action[1]">{{ item.action[0] }}</a>
        </div>
        <button type="button" [attr.aria-pressed]="paused()" (click)="paused.set(!paused())">
          {{ paused() ? 'Reanudar fotos' : 'Pausar fotos' }}
        </button>
      </div>
    }
  `,
  styleUrl: './page-banner.scss',
})
export class PageBanner {
  readonly url = input.required<string>();
  protected readonly paused = signal(false);
  protected readonly current = computed(() => BANNERS[this.url().split(/[?#]/)[0]] ?? null);
}
