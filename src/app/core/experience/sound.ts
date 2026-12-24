import { isPlatformBrowser } from '@angular/common';
import { DestroyRef, inject, Injectable, InjectionToken, PLATFORM_ID } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationStart, Router } from '@angular/router';
import { ExperiencePreferencesService } from './experience-preferences';
import { SOUND_CATALOG, SoundEvent } from './sound-catalog';
import type { Playback } from './sound-player';

export const AUDIO_CONTEXT = new InjectionToken<() => AudioContext | null>('AUDIO_CONTEXT', {
  providedIn: 'root',
  factory: () => () => (typeof AudioContext === 'undefined' ? null : new AudioContext()),
});

const MIN_GAP_MS = 120;
const isAdminUrl = (url: string) => /^\/admin(\/|\?|#|$)/.test(url);

/**
 * Opt-in sound. One sound at a time, rate limited, silent in administration.
 * `play` must be called from a user interaction, never on load or plain navigation.
 */
@Injectable({ providedIn: 'root' })
export class SoundService {
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly preferences = inject(ExperiencePreferencesService);
  private readonly router = inject(Router);
  private readonly createContext = inject(AUDIO_CONTEXT);

  private context: AudioContext | null = null;
  private playing: Playback | null = null;
  private readonly lastPlayed = new Map<SoundEvent, number>();
  private lastAny = -Infinity;

  constructor() {
    this.router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event instanceof NavigationStart && isAdminUrl(event.url)) this.stop();
    });
    inject(DestroyRef).onDestroy(() => this.release());
  }

  /** The click that enables sound is also the gesture that unlocks audio. */
  async toggle(): Promise<void> {
    if (this.preferences.soundEnabled()) {
      this.preferences.setSoundEnabled(false);
      this.release();
    } else {
      this.preferences.setSoundEnabled(true);
      await this.play('ACTION_SUCCESS');
    }
  }

  async play(event: SoundEvent): Promise<boolean> {
    if (!this.allowed()) return false;
    const asset = SOUND_CATALOG[event];
    const now = performance.now();
    const last = this.lastPlayed.get(event) ?? -Infinity;
    if (now - last < asset.cooldownMs || now - this.lastAny < MIN_GAP_MS) return false;
    this.lastPlayed.set(event, now);
    this.lastAny = now;

    try {
      const context = (this.context ??= this.createContext());
      if (!context) return false;
      if (context.state === 'suspended') await context.resume();
      const { startSound } = await import('./sound-player');
      // The user may have muted or changed area while loading.
      if (!this.allowed()) return false;
      this.stop();
      this.playing = await startSound(context, asset, this.preferences.volume());
      return true;
    } catch {
      // Sound is never the only feedback, so a failure is not surfaced.
      return false;
    }
  }

  stop(): void {
    this.playing?.stop();
    this.playing = null;
  }

  private allowed(): boolean {
    return this.browser && this.preferences.soundEnabled() && !isAdminUrl(this.router.url);
  }

  private release(): void {
    this.stop();
    void this.context?.close().catch(() => undefined);
    this.context = null;
  }
}
