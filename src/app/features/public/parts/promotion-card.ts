import { Component, computed, inject, input, output } from '@angular/core';
import { Promotion } from '@api/content.models';
import { BusinessInfoStore } from '@core/content/business-info';
import { CrtCard } from '@shared/ui/card';
import { CrtCountdown } from '@shared/ui/countdown';
import { whatsappUrl } from '@shared/util/links';

/** One current campaign. The API publishes no image, address or item list for it. */
@Component({
  selector: 'app-promotion-card',
  imports: [CrtCard, CrtCountdown],
  template: `
    @let item = promotion();
    <app-crt-card>
      @if (item.benefit) {
        <p class="benefit">{{ item.benefit }}</p>
      }
      <h3>{{ item.name }}</h3>
      @if (item.description) {
        <p>{{ item.description }}</p>
      }
      @if (item.startsOn) {
        <p class="meta">Desde el {{ item.startsOn }}</p>
      }
      <app-crt-countdown [endsAt]="item.endsAt" (expired)="expired.emit(item.id)" />
      @if (enquiry(); as url) {
        <div class="card-actions">
          <a class="cta cta--secondary" [href]="url" target="_blank" rel="noopener noreferrer"
            >Consultar<span class="crt-sr-only"> la promoción {{ item.name }} por WhatsApp</span></a
          >
        </div>
      }
    </app-crt-card>
  `,
  styles: `
    app-crt-card {
      display: flex;
      height: 100%;
      flex-direction: column;
      align-items: flex-start;
      border-top: var(--crt-accent-width) solid var(--crt-accent);
    }
    p {
      margin: 0 0 var(--crt-space-2);
    }
    .benefit {
      font: 700 var(--crt-text-xl) var(--crt-font-display);
      text-transform: uppercase;
    }
    .card-actions {
      margin-top: auto;
      padding-top: var(--crt-space-4);
    }
  `,
})
export class PromotionCard {
  readonly promotion = input.required<Promotion>();
  /** Id of the campaign whose published end was reached. */
  readonly expired = output<string>();

  private readonly business = inject(BusinessInfoStore);
  protected readonly enquiry = computed(() => {
    const info = this.business.info();
    return whatsappUrl(
      info?.whatsapp,
      info?.whatsappMessage,
      `Quiero consultar la promoción "${this.promotion().name}".`,
    );
  });
}
