import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  computed,
  DestroyRef,
  effect,
  inject,
  Injectable,
  PLATFORM_ID,
  signal,
} from '@angular/core';

export type ExperienceMode = 'racing' | 'street';
/** How much the UI may move: full (Racing), light (Street) or none (reduced motion). */
export type MotionLevel = 'full' | 'light' | 'none';

interface StoredPreferences {
  mode: ExperienceMode;
  soundEnabled: boolean;
  volume: number;
  reduceMotion: boolean;
}

/** Only non-sensitive UI choices are persisted here. */
export const PREFERENCES_KEY = 'crt-experience';

@Injectable({ providedIn: 'root' })
export class ExperiencePreferencesService {
  private readonly document = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  private readonly state = signal<StoredPreferences>({
    mode: 'racing',
    soundEnabled: false,
    volume: 0.5,
    reduceMotion: false,
  });
  private readonly systemReduced = signal(false);

  readonly mode = computed(() => this.state().mode);
  readonly soundEnabled = computed(() => this.state().soundEnabled);
  readonly volume = computed(() => this.state().volume);
  readonly userReducedMotion = computed(() => this.state().reduceMotion);
  readonly systemReducedMotion = this.systemReduced.asReadonly();
  /** The system accessibility setting always wins over decorative effects. */
  readonly reducedMotion = computed(() => this.systemReduced() || this.userReducedMotion());
  readonly motionLevel = computed<MotionLevel>(() => {
    if (this.reducedMotion()) return 'none';
    return this.mode() === 'street' ? 'light' : 'full';
  });

  constructor() {
    if (!this.browser) return;
    const destroyRef = inject(DestroyRef);

    effect(() => {
      const root = this.document.documentElement;
      root.dataset['mode'] = this.mode();
      root.dataset['motion'] = this.motionLevel();
    });

    // After hydration, so the first client render matches the server one.
    afterNextRender(() => {
      this.state.update((state) => ({ ...state, ...this.read() }));
      const query = this.document.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)');
      if (!query) return;
      this.systemReduced.set(query.matches);
      const onChange = () => this.systemReduced.set(query.matches);
      query.addEventListener('change', onChange);
      destroyRef.onDestroy(() => query.removeEventListener('change', onChange));
    });
  }

  setMode(mode: ExperienceMode): void {
    this.save({ mode });
  }

  setSoundEnabled(soundEnabled: boolean): void {
    this.save({ soundEnabled });
  }

  setVolume(volume: number): void {
    if (Number.isFinite(volume)) this.save({ volume: Math.min(1, Math.max(0, volume)) });
  }

  setReducedMotion(reduceMotion: boolean): void {
    this.save({ reduceMotion });
  }

  private save(change: Partial<StoredPreferences>): void {
    this.state.update((state) => ({ ...state, ...change }));
    if (!this.browser) return;
    try {
      this.document.defaultView?.localStorage.setItem(
        PREFERENCES_KEY,
        JSON.stringify(this.state()),
      );
    } catch {
      // Storage blocked or full: the choice lasts until reload.
    }
  }

  private read(): Partial<StoredPreferences> {
    try {
      const raw = this.document.defaultView?.localStorage.getItem(PREFERENCES_KEY);
      const stored = JSON.parse(raw ?? '{}') as Record<string, unknown>;
      const result: Partial<StoredPreferences> = {};
      const { mode, soundEnabled, volume, reduceMotion } = stored;
      if (mode === 'racing' || mode === 'street') result.mode = mode;
      if (typeof soundEnabled === 'boolean') result.soundEnabled = soundEnabled;
      if (typeof volume === 'number' && volume >= 0 && volume <= 1) result.volume = volume;
      if (typeof reduceMotion === 'boolean') result.reduceMotion = reduceMotion;
      return result;
    } catch {
      return {};
    }
  }
}
