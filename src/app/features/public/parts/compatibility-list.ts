import { Component, input } from '@angular/core';
import { Compatibility } from '@api/catalog.models';

/** Fitment confirmed by the workshop. Nothing is inferred from similar models. */
@Component({
  selector: 'app-compatibility-list',
  template: `
    <ul>
      @for (item of items(); track $index) {
        <li class="point">
          <h3>{{ item.manufacturer }} {{ item.model }}</h3>
          <p class="meta">
            @if (item.generation) {
              Generación {{ item.generation }} ·
            }
            @if (item.variant) {
              Variante {{ item.variant }} ·
            }
            Años {{ item.years }}
          </p>
          @if (item.notes) {
            <p>{{ item.notes }}</p>
          }
        </li>
      }
    </ul>
  `,
  styles: `
    ul {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 16rem), 1fr));
      gap: var(--crt-space-3);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    h3,
    p {
      margin: 0 0 var(--crt-space-1);
    }
  `,
})
export class CompatibilityList {
  readonly items = input.required<readonly Compatibility[]>();
}
