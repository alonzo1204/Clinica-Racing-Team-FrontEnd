import { Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { MotorcycleApi } from '@api/motorcycle.api';
import { Motorcycle } from '@api/motorcycle.models';
import { SITE_ORIGIN } from '@core/config/site-origin';
import { BusinessInfoStore } from '@core/content/business-info';
import { CrtLoadState } from '@shared/ui/load-state';
import { Reveal } from '@shared/ui/reveal';
import { CrtSectionHeading } from '@shared/ui/section-heading';
import { NotFound } from '../not-found/not-found';
import { usePageSeo, usePageStatus } from '../page';
import { CampaignTerms } from '../parts/campaign-terms';
import { PriceBlock } from '../parts/price-block';
import { AvailabilityBadge } from '../parts/availability-badge';
import { MediaGallery } from '../parts/media-gallery';
import { MotorcycleCard } from '../parts/motorcycle-card';
import { CONDITION_LABEL, motorcycleEnquiry } from '../parts/motorcycle-enquiry';
import { TechSheet } from '../parts/tech-sheet';
import { LastShowroomView } from './last-view';
import { motorcycleStructuredData } from './motorcycle-structured-data';

@Component({
  selector: 'app-motorcycle-detail',
  imports: [
    RouterLink,
    AvailabilityBadge,
    CampaignTerms,
    CrtLoadState,
    PriceBlock,
    CrtSectionHeading,
    MediaGallery,
    MotorcycleCard,
    NotFound,
    Reveal,
    TechSheet,
  ],
  templateUrl: './motorcycle-detail.html',
})
export class MotorcycleDetail {
  readonly slug = input.required<string>();

  private readonly api = inject(MotorcycleApi);
  private readonly business = inject(BusinessInfoStore);
  private readonly siteOrigin = inject(SITE_ORIGIN);
  protected readonly lastView = inject(LastShowroomView);

  protected readonly resource = rxResource({
    params: () => this.slug(),
    stream: ({ params }) => this.api.motorcycle(params),
  });
  protected readonly motorcycle = computed(() =>
    this.resource.hasValue() ? (this.resource.value() ?? null) : null,
  );
  protected readonly missing = computed(
    () => this.resource.hasValue() && this.resource.value() === null,
  );

  /** Secondary data: the page stands without it. */
  private readonly relatedResource = rxResource({
    params: () => this.motorcycle()?.slug,
    stream: ({ params }) => this.api.related(params),
  });
  protected readonly related = computed(() =>
    this.relatedResource.hasValue() ? this.relatedResource.value() : [],
  );

  /** Headline facts; unpublished ones are left out. */
  protected readonly headline = computed(() => {
    const item = this.motorcycle();
    if (!item) return [];
    const model = [item.model, item.variant, item.generation && `(${item.generation})`];
    return [
      ['Marca', item.brand],
      ['Modelo', model.filter(Boolean).join(' ')],
      ['Año', String(item.year)],
      ['Condición', CONDITION_LABEL[item.condition]],
      ['Segmento', item.segment],
      ['Cilindrada', item.displacement],
      ['Kilometraje', item.mileage],
      ['Código', item.code],
    ].flatMap(([name, value]) => (name && value ? [{ name, value }] : []));
  });
  protected readonly enquiry = computed(() => {
    const item = this.motorcycle();
    return item && motorcycleEnquiry(this.business.info(), this.siteOrigin, item);
  });

  private checked: string | null = null;

  /** A campaign reached its end: ask once for the price that applies now. */
  protected recheck(): void {
    if (this.checked === this.slug()) return;
    this.checked = this.slug();
    this.resource.reload();
  }

  constructor() {
    usePageStatus(this.resource);
    usePageSeo(() => {
      const item = this.motorcycle();
      const path = `/motocicletas/${this.slug()}`;
      return {
        path,
        title: item?.seo.title ?? `${item?.title ?? 'Motocicleta'} · CRT`,
        description: item?.seo.description ?? (item ? describe(item) : null),
        image: item?.shareImage?.url,
        noindex: this.missing(),
        structuredData: item && motorcycleStructuredData(item, this.siteOrigin, path),
      };
    });
  }
}

const describe = (item: Motorcycle) => (item.summary || item.description).slice(0, 160);
