import { Component, computed, input, output } from '@angular/core';
import { Raffle, RaffleState } from '@api/raffle.models';
import { CrtCountdown } from '@shared/ui/countdown';
import { dateTime } from '@shared/util/format';

const NEXT: Partial<Record<RaffleState, readonly ['opensAt' | 'closesAt' | 'drawAt', string]>> = {
  SCHEDULED: ['opensAt', 'La venta abre el'],
  OPEN: ['closesAt', 'La venta cierra el'],
  PAUSED: ['closesAt', 'La venta cierra el'],
  SALES_CLOSED: ['drawAt', 'El sorteo es el'],
  RECONCILING: ['drawAt', 'El sorteo es el'],
  READY_TO_DRAW: ['drawAt', 'El sorteo es el'],
};

/** Counts down to the next published instant of the current state. */
@Component({
  selector: 'app-raffle-timing',
  imports: [CrtCountdown],
  template: `
    @if (next(); as target) {
      <app-crt-countdown
        [heading]="target.heading"
        [endsAt]="target.at"
        (expired)="expired.emit()"
      />
    } @else if (drawn()) {
      <p>Fecha del sorteo: {{ drawn() }}</p>
    }
  `,
})
export class RaffleTiming {
  readonly raffle = input.required<Raffle>();
  readonly expired = output();

  protected readonly next = computed(() => {
    const raffle = this.raffle();
    const step = NEXT[raffle.state];
    return step && raffle[step[0]] ? { at: raffle[step[0]], heading: step[1] } : null;
  });
  protected readonly drawn = computed(() =>
    this.raffle().state === 'COMPLETED' ? dateTime(this.raffle().drawAt) : null,
  );
}
