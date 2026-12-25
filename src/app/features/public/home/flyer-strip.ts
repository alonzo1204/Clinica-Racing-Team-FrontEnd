import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

const FLYERS = [
  { photo: 'helmet', title: 'Cascos y equipo', action: 'Abrir catálogo', path: '/productos' },
  {
    photo: 'moto-s1000',
    title: 'Motos en exhibición',
    action: 'Entrar al showroom',
    path: '/motocicletas',
  },
  { photo: 'exhaust', title: 'Escapes y repuestos', action: 'Abrir catálogo', path: '/productos' },
  {
    photo: 'workshop-hands',
    title: 'Manos de taller',
    action: 'Conocer el taller',
    path: '/servicios',
  },
  {
    photo: 'race-yellow',
    title: 'Sorteos con boleto digital',
    action: 'Quiero participar',
    path: '/sorteos',
  },
  {
    photo: 'road-gravel',
    title: 'Proyectos sobre ruedas',
    action: 'Mirar trabajos',
    path: '/proyectos',
  },
];

/** Endless band of flyers. The second copy only fills the loop and is hidden from everyone else. */
@Component({
  selector: 'app-flyer-strip',
  imports: [RouterLink],
  template: `
    <div class="window">
      <div class="track" [class.is-paused]="paused()">
        @for (copy of [0, 1]; track copy) {
          <ul [attr.aria-hidden]="copy ? true : null" [attr.inert]="copy ? '' : null">
            @for (flyer of flyers; track flyer.title) {
              <li>
                <a [routerLink]="flyer.path">
                  <img
                    [src]="'/assets/photos/' + flyer.photo + '-640.webp'"
                    alt=""
                    width="640"
                    height="427"
                    loading="lazy"
                    decoding="async"
                  />
                  <strong>{{ flyer.title }}</strong>
                  <span>{{ flyer.action }}</span>
                </a>
              </li>
            }
          </ul>
        }
      </div>
    </div>
    <button type="button" (click)="paused.set(!paused())">
      {{ paused() ? 'Mover flyers' : 'Detener flyers' }}
    </button>
  `,
  styleUrl: './flyer-strip.scss',
})
export class FlyerStrip {
  protected readonly flyers = FLYERS;
  protected readonly paused = signal(false);
}
