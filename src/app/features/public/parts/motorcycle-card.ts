import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MotorcycleSummary } from '@api/motorcycle.models';
import { SITE_ORIGIN } from '@core/config/site-origin';
import { BusinessInfoStore } from '@core/content/business-info';
import { CrtCard } from '@shared/ui/card';
import { CrtMedia } from '@shared/ui/media';
import { AvailabilityBadge } from './availability-badge';
import { CONDITION_LABEL, motorcycleEnquiry } from './motorcycle-enquiry';

@Component({
  selector: 'app-motorcycle-card',
  imports: [RouterLink, AvailabilityBadge, CrtCard, CrtMedia],
  template: `
    @let item = motorcycle();
    <app-crt-card interactive>
      <div class="photo">
        <app-crt-media
          fit="contain"
          sizes="(min-width: 64rem) 30rem, (min-width: 48rem) 50vw, 100vw"
          [image]="item.image"
          [priority]="priority()"
        />
        @if (item.condition) {
          <span class="condition">{{ conditions[item.condition] }}</span>
        }
      </div>
      @if (item.brand) {
        <p class="brand">{{ item.brand }}</p>
      }
      <h3>
        <a [routerLink]="['/motocicletas', item.slug]">{{ item.title }}</a>
      </h3>
      @if (model()) {
        <p class="meta">{{ model() }}</p>
      }
      @if (figures().length) {
        <ul class="figures">
          @for (figure of figures(); track $index) {
            <li>{{ figure }}</li>
          }
        </ul>
      }
      <app-availability-badge [value]="item.availability" />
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
        <a class="cta" [routerLink]="['/motocicletas', item.slug]"
          >Ver detalle<span class="crt-sr-only"> de {{ item.title }}</span></a
        >
        @if (enquiry(); as url) {
          <a class="cta cta--secondary" [href]="url" target="_blank" rel="noopener noreferrer"
            >Consultar<span class="crt-sr-only"> sobre {{ item.title }} por WhatsApp</span></a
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
      padding: var(--crt-space-4);
    }
    .photo {
      position: relative;
      width: 100%;
      overflow: hidden;
    }
    app-crt-media {
      width: 100%;
      transition: transform var(--crt-duration-base) var(--crt-ease-out);
    }
    // Small enough that the contained photograph is not cut.
    app-crt-card:hover app-crt-media {
      transform: scale(1.03);
    }
    :host-context(:root[data-motion='none']) app-crt-card:hover app-crt-media {
      transform: none;
    }
    @media (prefers-reduced-motion: reduce) {
      app-crt-card:hover app-crt-media {
        transform: none;
      }
    }
    .condition {
      position: absolute;
      top: 0;
      left: 0;
      padding: var(--crt-space-1) var(--crt-space-3);
      background: var(--crt-racing-red);
      color: var(--crt-white);
      font: 600 var(--crt-text-sm) var(--crt-font-display);
      text-transform: uppercase;
    }
    p {
      margin: var(--crt-space-2) 0 0;
    }
    .brand {
      margin-top: var(--crt-space-3);
      font: 600 var(--crt-text-sm) var(--crt-font-display);
      text-transform: uppercase;
      color: var(--crt-text-muted);
    }
    .figures {
      display: flex;
      flex-wrap: wrap;
      gap: var(--crt-space-1) var(--crt-space-4);
      margin: var(--crt-space-2) 0;
      padding: 0;
      list-style: none;
      font-weight: 600;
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
export class MotorcycleCard {
  readonly motorcycle = input.required<MotorcycleSummary>();
  /** For the image likely to be the largest paint of the page. */
  readonly priority = input(false);

  private readonly business = inject(BusinessInfoStore);
  private readonly siteOrigin = inject(SITE_ORIGIN);

  protected readonly conditions = CONDITION_LABEL;
  protected readonly model = computed(() =>
    [this.motorcycle().model, this.motorcycle().variant].filter(Boolean).join(' '),
  );
  protected readonly figures = computed(() => {
    const item = this.motorcycle();
    return [item.year, item.displacement, item.mileage].filter((value) => value !== null);
  });
  protected readonly enquiry = computed(() =>
    motorcycleEnquiry(this.business.info(), this.siteOrigin, this.motorcycle()),
  );
}
