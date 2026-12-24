import { afterNextRender, DestroyRef, Directive, ElementRef, inject } from '@angular/core';
import { MotionService } from '@core/experience/motion';

/**
 * Animates content that scrolls into view. Content is never hidden beforehand, so what is
 * already on screen (and server rendered) stays untouched.
 */
@Directive({ selector: '[appReveal]' })
export class Reveal {
  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const motion = inject(MotionService);
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      if (typeof IntersectionObserver === 'undefined') return;
      let first = true;
      let animation: Animation | null = null;
      const observer = new IntersectionObserver((entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        if (visible) {
          if (!first) animation = motion.animate(element, 'reveal');
          observer.disconnect();
        }
        first = false;
      });
      observer.observe(element);
      destroyRef.onDestroy(() => {
        observer.disconnect();
        animation?.cancel();
      });
    });
  }
}
