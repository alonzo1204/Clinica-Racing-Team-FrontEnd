import { Component, computed, input } from '@angular/core';

/** Decorative placeholder; announce the loading state next to it. */
@Component({
  selector: 'app-crt-skeleton',
  host: { 'aria-hidden': 'true' },
  template: `
    @for (line of rows(); track line) {
      <span [style.height]="height()"></span>
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: var(--crt-space-2);
    }
    span {
      display: block;
      border-radius: var(--crt-radius-sm);
      background: color-mix(in srgb, var(--crt-text) 14%, transparent);
      animation: pulse 1.4s ease-in-out infinite alternate;
    }
    span:last-child:not(:first-child) {
      width: 60%;
    }
    @keyframes pulse {
      to {
        opacity: 0.45;
      }
    }
    :host-context([data-motion='light']) span {
      animation: none;
    }
  `,
})
export class CrtSkeleton {
  readonly lines = input(1);
  readonly height = input('1rem');
  protected readonly rows = computed(() => Array.from({ length: this.lines() }, (_, i) => i));
}
