import { Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { CatalogApi } from '@api/catalog.api';
import { Product } from '@api/catalog.models';
import { SITE_ORIGIN } from '@core/config/site-origin';
import { BusinessInfoStore } from '@core/content/business-info';
import { CrtBadge } from '@shared/ui/badge';
import { CrtLoadState } from '@shared/ui/load-state';
import { CrtSectionHeading } from '@shared/ui/section-heading';
import { NotFound } from '../not-found/not-found';
import { usePageSeo, usePageStatus } from '../page';
import { CampaignTerms } from '../parts/campaign-terms';
import { PriceBlock } from '../parts/price-block';
import { CompatibilityList } from '../parts/compatibility-list';
import { MediaGallery } from '../parts/media-gallery';
import { ProductCard } from '../parts/product-card';
import { productEnquiry } from '../parts/product-enquiry';
import { LastCatalogView } from './last-view';
import { productStructuredData } from './product-structured-data';

@Component({
  selector: 'app-product-detail',
  imports: [
    RouterLink,
    CompatibilityList,
    MediaGallery,
    CrtBadge,
    CampaignTerms,
    CrtLoadState,
    PriceBlock,
    CrtSectionHeading,
    NotFound,
    ProductCard,
  ],
  templateUrl: './product-detail.html',
})
export class ProductDetail {
  readonly slug = input.required<string>();

  private readonly api = inject(CatalogApi);
  private readonly business = inject(BusinessInfoStore);
  private readonly siteOrigin = inject(SITE_ORIGIN);
  protected readonly lastView = inject(LastCatalogView);

  protected readonly resource = rxResource({
    params: () => this.slug(),
    stream: ({ params }) => this.api.product(params),
  });
  protected readonly product = computed(() =>
    this.resource.hasValue() ? (this.resource.value() ?? null) : null,
  );
  protected readonly missing = computed(
    () => this.resource.hasValue() && this.resource.value() === null,
  );

  /** Secondary data: the product page stands without them. */
  private readonly facets = rxResource({
    params: () => (Object.keys(this.product()?.attributes ?? {}).length ? true : undefined),
    stream: () => this.api.facets(),
  });
  private readonly relatedResource = rxResource({
    params: () => this.product()?.slug,
    stream: ({ params }) => this.api.related(params),
  });
  protected readonly related = computed(() =>
    this.relatedResource.hasValue() ? this.relatedResource.value() : [],
  );

  /** Only attributes the category defines have a name worth showing. */
  protected readonly specifications = computed(() => {
    const product = this.product();
    if (!product || !this.facets.hasValue()) return [];
    const category = this.facets.value().categories.find((item) => item.id === product.categoryId);
    return (category?.attributes ?? []).flatMap((definition) => {
      const value = displayValue(product.attributes[definition.key]);
      if (value === null) return [];
      const unit = definition.unit ? ` ${definition.unit}` : '';
      return [{ name: definition.name, value: `${value}${unit}` }];
    });
  });

  protected readonly enquiry = computed(() => {
    const product = this.product();
    return product && productEnquiry(this.business.info(), this.siteOrigin, product);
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
      const product = this.product();
      const path = `/productos/${this.slug()}`;
      return {
        path,
        title: product?.seo.title ?? `${product?.name ?? 'Producto'} · CRT`,
        description: product?.seo.description ?? (product ? describe(product) : null),
        image: product?.image?.url,
        noindex: this.missing(),
        structuredData: product && productStructuredData(product, this.siteOrigin, path),
      };
    });
  }
}

const describe = (product: Product) => (product.summary || product.description).slice(0, 160);

function displayValue(value: unknown): string | null {
  if (typeof value === 'boolean') return value ? 'Sí' : 'No';
  if (typeof value === 'number') return String(value);
  if (typeof value === 'string') return value.trim() || null;
  if (Array.isArray(value)) {
    return value.filter((item) => typeof item === 'string').join(', ') || null;
  }
  return null;
}
