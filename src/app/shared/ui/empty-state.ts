import { Component, input } from '@angular/core';

@Component({
  selector: 'app-crt-empty-state',
  template: `
    <h2>{{ heading() }}</h2>
    <ng-content />
  `,
  styleUrl: './state-panel.scss',
})
export class CrtEmptyState {
  readonly heading = input.required<string>();
}
