import { Component, input } from '@angular/core';

/** The one way prices are shown: what the backend charges, and what it was before. */
@Component({
  selector: 'app-price-block',
  template: `
    <p class="price" [class.price--large]="large()">
      @if (price()) {
        @if (previousPrice()) {
          <s><span class="crt-sr-only">Antes </span>{{ previousPrice() }}</s>
        }
        {{ price() }}
      } @else {
        Consultar precio
      }
    </p>
    @if (saving()) {
      <p class="saving">Ahorras {{ saving() }}</p>
    }
    @if (promotion()) {
      <p class="meta">{{ promotion() }}</p>
    }
  `,
  styles: `
    p {
      margin: var(--crt-space-2) 0 0;
    }
    .saving {
      color: var(--crt-success-text);
      font-weight: 600;
    }
  `,
})
export class PriceBlock {
  readonly price = input.required<string | null>();
  readonly previousPrice = input<string | null>(null);
  readonly saving = input<string | null>(null);
  readonly promotion = input<string | null>(null);
  readonly large = input(false);
}
