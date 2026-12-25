import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

const FLYERS = [
  ['/sorteos', 'race-yellow', 'Gana con tu boleto', 'Participar ahora'],
  ['/motocicletas', 'moto-s1000', 'Tu próxima moto', 'Entrar al showroom'],
  ['/productos', 'helmet', 'Equipo y repuestos', 'Abrir catálogo'],
  ['/servicios', 'workshop-hands', 'Ponla a punto', 'Conocer el taller'],
] as const;

/** Two flyers to other sections at the foot of every page, outside the purchase steps. */
@Component({
  selector: 'app-cross-flyers',
  imports: [RouterLink],
  template: `
    @if (flyers().length) {
      <ul>
        @for (flyer of flyers(); track flyer[0]) {
          <li>
            <a [routerLink]="flyer[0]">
              <img
                [src]="'/assets/photos/' + flyer[1] + '-640.webp'"
                [srcset]="
                  '/assets/photos/' +
                  flyer[1] +
                  '-640.webp 640w, /assets/photos/' +
                  flyer[1] +
                  '-1280.webp 1280w'
                "
                sizes="(min-width: 48rem) 36rem, 100vw"
                alt=""
                width="640"
                height="400"
                loading="lazy"
              />
              <strong>{{ flyer[2] }}</strong>
              <span>{{ flyer[3] }}</span>
            </a>
          </li>
        }
      </ul>
    }
  `,
  styleUrl: './cross-flyers.scss',
})
export class CrossFlyers {
  readonly url = input.required<string>();
  protected readonly flyers = computed(() => {
    const path = this.url().split(/[?#]/)[0];
    if (path.endsWith('/comprar')) return [];
    const others = FLYERS.filter(([section]) => !path.startsWith(section));
    // A different pair on different pages.
    const start = path.length % others.length;
    return [others[start], others[(start + 1) % others.length]];
  });
}
