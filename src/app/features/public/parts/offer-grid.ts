import { Component, inject, input } from '@angular/core';
import { Offer } from '@api/content.models';
import { BusinessInfoStore } from '@core/content/business-info';
import { CrtCard } from '@shared/ui/card';
import { CrtMedia } from '@shared/ui/media';
import { whatsappUrl } from '@shared/util/links';

/** Featured products or motorcycles. Catalogue pages do not exist yet, so only enquiries. */
@Component({
  selector: 'app-offer-grid',
  imports: [CrtCard, CrtMedia],
  template: `
    <ul class="cards">
      @for (offer of offers(); track offer.id) {
        <li>
          <app-crt-card>
            <app-crt-media [image]="offer.image" />
            <h3>{{ offer.title }}</h3>
            @if (offer.promotion) {
              <p class="meta">{{ offer.promotion }}</p>
            }
            @if (offer.price) {
              <p class="price">
                @if (offer.previousPrice) {
                  <s><span class="crt-sr-only">Antes </span>{{ offer.previousPrice }}</s>
                }
                {{ offer.price }}
              </p>
            }
            @if (enquiry(offer.title); as url) {
              <a class="cta cta--secondary" [href]="url" target="_blank" rel="noopener noreferrer"
                >Consultar<span class="crt-sr-only"> sobre {{ offer.title }} por WhatsApp</span></a
              >
            }
          </app-crt-card>
        </li>
      }
    </ul>
  `,
})
export class OfferGrid {
  readonly offers = input.required<readonly Offer[]>();
  private readonly business = inject(BusinessInfoStore);

  protected enquiry(title: string) {
    return whatsappUrl(this.business.info()?.whatsapp, `Hola, quiero consultar sobre: ${title}`);
  }
}
