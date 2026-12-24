import { Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Raffle, RAFFLE_STATES } from '@api/raffle.models';
import { CrtBadge } from '@shared/ui/badge';
import { CrtCard } from '@shared/ui/card';
import { CrtMedia } from '@shared/ui/media';
import { RaffleTiming } from './raffle-timing';

@Component({
  selector: 'app-raffle-card',
  imports: [RouterLink, CrtBadge, CrtCard, CrtMedia, RaffleTiming],
  template: `
    @let item = raffle();
    <app-crt-card>
      <app-crt-media [image]="item.images[0] ?? null" />
      <p>
        <app-crt-badge [tone]="item.state === 'OPEN' ? 'success' : 'neutral'">
          {{ label() }}
        </app-crt-badge>
      </p>
      <h3>
        <a [routerLink]="['/sorteos', item.slug]">{{ item.name }}</a>
      </h3>
      <p>{{ item.summary }}</p>
      @if (item.price) {
        <p class="price">{{ item.price }} <span class="meta">por boleto</span></p>
      }
      <app-raffle-timing [raffle]="item" (expired)="expired.emit(item.id)" />
    </app-crt-card>
  `,
  styles: `
    app-crt-card {
      display: flex;
      height: 100%;
      flex-direction: column;
      gap: var(--crt-space-2);
    }
    p,
    h3 {
      margin: 0;
    }
  `,
})
export class RaffleCard {
  readonly raffle = input.required<Raffle>();
  readonly expired = output<string>();
  protected readonly label = computed(() => RAFFLE_STATES[this.raffle().state]);
}
