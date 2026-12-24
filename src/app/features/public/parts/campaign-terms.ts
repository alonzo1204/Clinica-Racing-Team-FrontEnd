import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Campaign } from '@api/content.models';
import { CrtCountdown } from '@shared/ui/countdown';

/** Validity of the discount applied to the product or motorcycle on screen. */
@Component({
  selector: 'app-campaign-terms',
  imports: [RouterLink, CrtCountdown],
  template: `
    @let item = campaign();
    <p>
      <strong>{{ item.name }}</strong>
    </p>
    @if (item.description) {
      <p>{{ item.description }}</p>
    }
    <app-crt-countdown [endsAt]="item.endsAt" (expired)="expired.emit()" />
    <p><a routerLink="/promociones">Ver promociones vigentes</a></p>
  `,
  styles: `
    :host {
      display: block;
      margin-block: var(--crt-space-4);
      padding: var(--crt-space-4);
      border-left: var(--crt-accent-width) solid var(--crt-accent);
      background: var(--crt-surface-raised);
    }
    p {
      margin: 0 0 var(--crt-space-2);
    }
    a {
      display: inline-flex;
      align-items: center;
      min-height: var(--crt-target-size);
      color: inherit;
    }
  `,
})
export class CampaignTerms {
  readonly campaign = input.required<Campaign>();
  readonly expired = output();
}
