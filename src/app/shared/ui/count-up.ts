import { Component, DestroyRef, effect, inject, input, signal } from '@angular/core';
import { ExperiencePreferencesService } from '@core/experience/experience-preferences';

/** Animated counter. Screen readers get only the final value. */
@Component({
  selector: 'app-count-up',
  template: `
    <span aria-hidden="true">{{ shown() }}</span>
    <span class="crt-sr-only">{{ value() }}</span>
  `,
})
export class CountUp {
  readonly value = input.required<number>();
  protected readonly shown = signal(0);
  private frame = 0;

  constructor() {
    const preferences = inject(ExperiencePreferencesService);
    inject(DestroyRef).onDestroy(() => this.cancel());

    effect(() => {
      const target = this.value();
      this.cancel();
      if (preferences.motionLevel() !== 'full' || typeof requestAnimationFrame !== 'function') {
        this.shown.set(target);
        return;
      }
      let start: number | undefined;
      const step = (time: number) => {
        const progress = Math.min(1, (time - (start ??= time)) / 700);
        this.shown.set(Math.round(target * progress));
        if (progress < 1) this.frame = requestAnimationFrame(step);
      };
      this.frame = requestAnimationFrame(step);
    });
  }

  private cancel(): void {
    if (this.frame) cancelAnimationFrame(this.frame);
    this.frame = 0;
  }
}
