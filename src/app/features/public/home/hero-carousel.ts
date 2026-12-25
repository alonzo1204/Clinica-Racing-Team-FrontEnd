import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { ContentImage, Link } from '@api/content.models';
import { ExperiencePreferencesService } from '@core/experience/experience-preferences';
import { AnimatedLogo } from '@shared/ui/animated-logo';
import { CrtMedia } from '@shared/ui/media';
import { Cta } from '../parts/cta';

export interface Slide {
  kicker: string;
  title: string;
  text: string | null;
  image: ContentImage;
  mobile?: ContentImage | null;
  /** A link published in the CMS wins over the fixed path. */
  cta?: Link | null;
  path: string;
  action: string;
}

const INTERVAL = 6000;

/**
 * Flyers that change on their own. The first one owns the page's h1. They stop with the pause
 * button, on hover or focus, in a hidden tab and when the visitor asks for no motion.
 */
@Component({
  selector: 'app-hero-carousel',
  imports: [RouterLink, AnimatedLogo, CrtMedia, Cta],
  templateUrl: './hero-carousel.html',
  styleUrl: './hero-carousel.scss',
  host: {
    role: 'region',
    'aria-roledescription': 'carrusel',
    'aria-label': 'Destacados',
    '(mouseenter)': 'hover.set(true)',
    '(mouseleave)': 'hover.set(false)',
    '(focusin)': 'focused.set(true)',
    '(focusout)': 'focused.set(false)',
    '(touchstart)': 'touch($event)',
    '(touchend)': 'release($event)',
  },
})
export class HeroCarousel {
  readonly slides = input.required<readonly Slide[]>();
  readonly whatsapp = input<string | null>(null);

  private readonly preferences = inject(ExperiencePreferencesService);
  protected readonly index = linkedSignal({
    source: () => this.slides().length,
    computation: () => 0,
  });
  protected readonly paused = signal(false);
  protected readonly hover = signal(false);
  protected readonly focused = signal(false);
  protected readonly running = computed(
    () => !this.paused() && this.preferences.motionLevel() !== 'none',
  );
  private startX = 0;

  constructor() {
    const destroyRef = inject(DestroyRef);
    // Timers only in the browser: the server renders the first flyer and settles.
    afterNextRender(() => {
      let ticks = 0;
      const timer = setInterval(() => {
        const wait = this.hover() || this.focused() || document.hidden || !this.running();
        ticks = wait ? 0 : ticks + 500;
        if (ticks < INTERVAL) return;
        ticks = 0;
        this.step(1);
      }, 500);
      destroyRef.onDestroy(() => clearInterval(timer));
    });
  }

  protected step(by: number): void {
    const total = this.slides().length;
    this.index.update((i) => (i + by + total) % total);
  }

  protected touch(event: TouchEvent): void {
    this.startX = event.changedTouches[0].clientX;
  }

  protected release(event: TouchEvent): void {
    const moved = event.changedTouches[0].clientX - this.startX;
    if (Math.abs(moved) > 50) this.step(moved < 0 ? 1 : -1);
  }
}
