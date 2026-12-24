import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProductSummary } from '@api/catalog.models';
import { SITE_ORIGIN } from '@core/config/site-origin';
import { BusinessInfoStore } from '@core/content/business-info';
import { CrtBadge } from '@shared/ui/badge';
import { CrtCard } from '@shared/ui/card';
import { CrtMedia } from '@shared/ui/media';
import { productEnquiry } from './product-enquiry';

@Component({
  selector: 'app-product-card',
  imports: [RouterLink, CrtBadge, CrtCard, CrtMedia],
  template: `
    @let item = product();
    <app-crt-card interactive>
      <app-crt-media fit="contain" [image]="item.image" [priority]="priority()" />
      @if (origin()) {
        <p class="meta">{{ origin() }}</p>
      }
      <h3>
        <a [routerLink]="['/productos', item.slug]">{{ item.name }}</a>
      </h3>
      <app-crt-badge [tone]="item.available ? 'success' : 'danger'">{{
        item.available ? 'Disponible' : 'Agotado'
      }}</app-crt-badge>
      <p class="price">
        @if (item.price) {
          @if (item.previousPrice) {
            <s><span class="crt-sr-only">Antes </span>{{ item.previousPrice }}</s>
          }
          {{ item.price }}
        } @else {
          Consultar precio
        }
      </p>
      @if (item.promotion) {
        <p class="meta">{{ item.promotion }}</p>
      }
      <div class="card-actions">
        <a class="cta" [routerLink]="['/productos', item.slug]"
          >Ver detalle<span class="crt-sr-only"> de {{ item.name }}</span></a
        >
        @if (enquiry(); as url) {
          <a class="cta cta--secondary" [href]="url" target="_blank" rel="noopener noreferrer"
            >{{ item.available ? 'Consultar' : 'Consultar reposición'
            }}<span class="crt-sr-only"> sobre {{ item.name }} por WhatsApp</span></a
          >
        }
      </div>
    </app-crt-card>
  `,
  styles: `
    app-crt-card {
      display: flex;
      height: 100%;
      flex-direction: column;
      align-items: flex-start;
    }
    app-crt-media {
      width: 100%;
    }
    p {
      margin: var(--crt-space-2) 0 0;
    }
    .card-actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--crt-space-2);
      margin-top: auto;
      padding-top: var(--crt-space-4);
    }
  `,
})
export class ProductCard {
  readonly product = input.required<ProductSummary>();
  /** For the image likely to be the largest paint of the page. */
  readonly priority = input(false);

  private readonly business = inject(BusinessInfoStore);
  private readonly siteOrigin = inject(SITE_ORIGIN);

  protected readonly origin = computed(() =>
    [this.product().brand, this.product().category].filter(Boolean).join(' · '),
  );
  protected readonly enquiry = computed(() =>
    productEnquiry(this.business.info(), this.siteOrigin, this.product()),
  );
}
