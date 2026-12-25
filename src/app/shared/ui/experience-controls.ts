import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import {
  ExperienceMode,
  ExperiencePreferencesService,
} from '@core/experience/experience-preferences';
import { CrtButton } from './button';

/** Header controls for mode and motion. */
@Component({
  selector: 'app-experience-controls',
  imports: [CrtButton],
  host: { '(keydown.escape)': 'close()' },
  templateUrl: './experience-controls.html',
  styleUrl: './experience-controls.scss',
})
export class ExperienceControls {
  protected readonly preferences = inject(ExperiencePreferencesService);
  private readonly trigger = viewChild.required<ElementRef<HTMLElement>>('trigger');
  protected readonly open = signal(false);
  protected readonly modes: { value: ExperienceMode; label: string; hint: string }[] = [
    { value: 'racing', label: 'Racing Mode', hint: 'Experiencia inmersiva' },
    { value: 'street', label: 'Street Mode', hint: 'Ligera y con poco movimiento' },
  ];

  protected setMode(mode: ExperienceMode): void {
    this.preferences.setMode(mode);
  }

  protected close(): void {
    if (!this.open()) return;
    this.open.set(false);
    this.trigger().nativeElement.querySelector('button')?.focus();
  }
}
