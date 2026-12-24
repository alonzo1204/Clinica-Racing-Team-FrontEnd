import { Component, computed, input } from '@angular/core';
import { MotorcycleAvailability } from '@api/motorcycle.models';
import { CrtBadge } from '@shared/ui/badge';

const STATES = {
  AVAILABLE: { label: 'Disponible', tone: 'success' },
  SOLD: { label: 'Vendida', tone: 'danger' },
  UNAVAILABLE: { label: 'No disponible', tone: 'neutral' },
} as const;

@Component({
  selector: 'app-availability-badge',
  imports: [CrtBadge],
  template: `<app-crt-badge [tone]="state().tone">{{ state().label }}</app-crt-badge>`,
})
export class AvailabilityBadge {
  readonly value = input.required<MotorcycleAvailability>();
  protected readonly state = computed(() => STATES[this.value()]);
}
