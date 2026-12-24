import { Component, computed, input } from '@angular/core';
import { AnimatedLogo } from './animated-logo';

const SWEEP = 240;

/** Tachometer loader. `progress` is real (0 to 1) or null when unknown; nothing is simulated. */
@Component({
  selector: 'app-brand-loader',
  imports: [AnimatedLogo],
  template: `
    <app-animated-logo size="sm" alt="" />
    <div
      class="gauge"
      role="progressbar"
      [attr.aria-label]="label()"
      aria-valuemin="0"
      aria-valuemax="100"
      [attr.aria-valuenow]="percent()"
    >
      <svg viewBox="0 0 120 100" aria-hidden="true">
        <path class="track" [attr.d]="arc" pathLength="100" />
        <path class="ticks" [attr.d]="arc" pathLength="100" />
        <path class="redline" [attr.d]="arc" pathLength="100" />
        @if (percent() !== null) {
          <path
            class="value"
            [attr.d]="arc"
            pathLength="100"
            [style.stroke-dashoffset]="100 - percent()!"
          />
        }
        <g class="needle" [class.sweep]="percent() === null" [style.transform]="needle()">
          <line x1="60" y1="60" x2="60" y2="22" />
        </g>
        <circle class="hub" cx="60" cy="60" r="6" />
        <circle class="lamp lamp--red" cx="46" cy="88" r="3" />
        <circle class="lamp" cx="60" cy="88" r="3" />
        <circle class="lamp lamp--green" cx="74" cy="88" r="3" />
      </svg>
    </div>
    <p role="status">{{ label() }}</p>
  `,
  styleUrl: './brand-loader.scss',
})
export class BrandLoader {
  readonly label = input('Cargando…');
  readonly progress = input<number | null>(null);

  protected readonly arc = 'M 21.03 82.5 A 45 45 0 1 1 98.97 82.5';
  protected readonly percent = computed(() => {
    const value = this.progress();
    return value === null ? null : Math.round(Math.min(1, Math.max(0, value)) * 100);
  });
  protected readonly needle = computed(() => {
    const percent = this.percent();
    return percent === null ? null : `rotate(${(percent / 100) * SWEEP - SWEEP / 2}deg)`;
  });
}
