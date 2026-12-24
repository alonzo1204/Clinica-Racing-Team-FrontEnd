import {
  booleanAttribute,
  Component,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import {
  ExperienceMode,
  ExperiencePreferencesService,
} from '@core/experience/experience-preferences';
import { SoundService } from '@core/experience/sound';
import { CrtButton } from './button';

/** Header controls for mode, motion and sound. Without `sound` (administration) audio is hidden. */
@Component({
  selector: 'app-experience-controls',
  imports: [CrtButton],
  host: { '(keydown.escape)': 'close()' },
  templateUrl: './experience-controls.html',
  styleUrl: './experience-controls.scss',
})
export class ExperienceControls {
  readonly sound = input(true, { transform: booleanAttribute });

  protected readonly preferences = inject(ExperiencePreferencesService);
  private readonly audio = inject(SoundService);
  private readonly trigger = viewChild.required<ElementRef<HTMLElement>>('trigger');
  protected readonly open = signal(false);
  protected readonly modes: { value: ExperienceMode; label: string; hint: string }[] = [
    { value: 'racing', label: 'Racing Mode', hint: 'Experiencia inmersiva' },
    { value: 'street', label: 'Street Mode', hint: 'Ligera y con poco movimiento' },
  ];

  protected toggleSound(): void {
    void this.audio.toggle();
  }

  protected setMode(mode: ExperienceMode): void {
    this.preferences.setMode(mode);
    if (mode === 'racing' && this.sound()) void this.audio.play('ENGINE_START');
  }

  protected setVolume(event: Event): void {
    this.preferences.setVolume(Number((event.target as HTMLInputElement).value) / 100);
  }

  protected close(): void {
    if (!this.open()) return;
    this.open.set(false);
    this.trigger().nativeElement.querySelector('button')?.focus();
  }
}
