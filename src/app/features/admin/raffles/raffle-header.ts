import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminPageHeader } from '../shared/page-header';
import { stateLabel } from './labels';

@Component({
  selector: 'app-raffle-header',
  imports: [RouterLink, AdminPageHeader],
  template: `
    <app-admin-page-header [heading]="heading()">
      <a [routerLink]="['/admin/raffles', id()]">Volver al sorteo</a>
    </app-admin-page-header>
    @if (raffle(); as event) {
      <p>{{ event.name }} · {{ label() }} · {{ event.published ? 'Publicado' : 'Sin publicar' }}</p>
    }
  `,
})
export class RaffleHeader {
  readonly id = input.required<string>();
  readonly heading = input.required<string>();
  readonly raffle = input<{ name: string; state: string; published: boolean } | null>(null);
  protected readonly label = computed(() => stateLabel(this.raffle()?.state));
}
