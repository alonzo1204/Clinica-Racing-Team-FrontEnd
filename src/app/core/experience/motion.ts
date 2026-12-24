import { inject, Injectable } from '@angular/core';
import { ExperiencePreferencesService } from './experience-preferences';

export type MotionPreset = 'fade' | 'reveal' | 'scale' | 'press' | 'success' | 'error';

const PRESETS: Record<MotionPreset, Keyframe[]> = {
  fade: [{ opacity: 0 }, { opacity: 1 }],
  reveal: [
    { opacity: 0, transform: 'translateY(16px)' },
    { opacity: 1, transform: 'none' },
  ],
  scale: [
    { opacity: 0, transform: 'scale(0.96)' },
    { opacity: 1, transform: 'none' },
  ],
  press: [{ transform: 'scale(1)' }, { transform: 'scale(0.97)' }, { transform: 'scale(1)' }],
  success: [{ transform: 'scale(1)' }, { transform: 'scale(1.04)' }, { transform: 'scale(1)' }],
  error: [
    { transform: 'translateX(0)' },
    { transform: 'translateX(-6px)' },
    { transform: 'translateX(6px)' },
    { transform: 'translateX(0)' },
  ],
};

/** Web Animations API behind the user's motion preference. */
@Injectable({ providedIn: 'root' })
export class MotionService {
  private readonly preferences = inject(ExperiencePreferencesService);

  /** Returns the animation so the caller can cancel it, or null when nothing should move. */
  animate(element: Element, preset: MotionPreset, delay = 0): Animation | null {
    const level = this.preferences.motionLevel();
    if (level === 'none' || typeof element.animate !== 'function') return null;
    return element.animate(PRESETS[preset], {
      duration: level === 'light' ? 140 : 360,
      delay: level === 'light' ? 0 : delay,
      easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
      fill: 'backwards',
    });
  }
}
