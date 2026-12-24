import { Component, computed, input } from '@angular/core';
import { CrtBadge } from '@shared/ui/badge';

const LABELS: Record<string, [string, 'neutral' | 'success' | 'danger']> = {
  DRAFT: ['Borrador', 'neutral'],
  PUBLISHED: ['Publicado', 'success'],
  ARCHIVED: ['Archivado', 'danger'],
};

@Component({
  selector: 'app-admin-status',
  imports: [CrtBadge],
  template: `<app-crt-badge [tone]="view()[1]">{{ view()[0] }}</app-crt-badge>`,
})
export class AdminStatusBadge {
  readonly status = input.required<string>();
  protected readonly view = computed(() => LABELS[this.status()] ?? [this.status(), 'neutral']);
}
