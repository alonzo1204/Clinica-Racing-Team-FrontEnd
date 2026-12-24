import { booleanAttribute, Component, computed, input } from '@angular/core';

/** CRT progress bar; `segmented` gives the instrument look. A null value is indeterminate. */
@Component({
  selector: 'app-racing-progress',
  host: {
    role: 'progressbar',
    'aria-valuemin': '0',
    'aria-valuemax': '100',
    '[attr.aria-label]': 'label()',
    '[attr.aria-valuenow]': 'percent()',
    '[class.segmented]': 'segmented()',
    '[class.indeterminate]': 'percent() === null',
  },
  template: `<span [style.transform]="scale()"></span>`,
  styles: `
    :host {
      display: block;
      overflow: hidden;
      height: 0.75rem;
      border-radius: var(--crt-radius-sm);
      background: color-mix(in srgb, var(--crt-text) 14%, transparent);
    }
    :host(.segmented) {
      mask: repeating-linear-gradient(90deg, #000 0 0.75rem, transparent 0.75rem 1rem);
    }
    span {
      display: block;
      height: 100%;
      background: var(--crt-gradient-racing);
      transform-origin: left;
      transition: transform var(--crt-duration-slow) var(--crt-ease-out);
    }
    :host(.indeterminate) span {
      width: 35%;
      animation: slide 1.4s var(--crt-ease-in-out) infinite alternate;
    }
    @keyframes slide {
      to {
        transform: translateX(186%);
      }
    }
  `,
})
export class RacingProgress {
  readonly label = input.required<string>();
  readonly value = input<number | null>(null);
  readonly segmented = input(false, { transform: booleanAttribute });

  protected readonly percent = computed(() => {
    const value = this.value();
    return value === null ? null : Math.round(Math.min(100, Math.max(0, value)));
  });
  protected readonly scale = computed(() => {
    const percent = this.percent();
    return percent === null ? null : `scaleX(${percent / 100})`;
  });
}
