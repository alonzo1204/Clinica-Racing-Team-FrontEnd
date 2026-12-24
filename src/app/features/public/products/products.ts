import { Component, computed, effect, inject, linkedSignal, signal } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CatalogApi } from '@api/catalog.api';
import {
  AVAILABILITY,
  CatalogFilters,
  isFiltered,
  readFilters,
  SORTS,
  sortParam,
  toQueryParams,
} from '@api/catalog.query';
import { ContentApi } from '@api/content.api';
import { CrtButton } from '@shared/ui/button';
import { CrtEmptyState } from '@shared/ui/empty-state';
import { CrtLoadState } from '@shared/ui/load-state';
import { CrtMedia } from '@shared/ui/media';
import { CrtSectionHeading } from '@shared/ui/section-heading';
import { usePageSeo, usePageStatus } from '../page';
import { Cta } from '../parts/cta';
import { ProductCard } from '../parts/product-card';
import { LastCatalogView } from './last-view';

@Component({
  selector: 'app-products',
  imports: [
    RouterLink,
    CrtButton,
    CrtEmptyState,
    CrtLoadState,
    CrtMedia,
    CrtSectionHeading,
    Cta,
    ProductCard,
  ],
  templateUrl: './products.html',
})
export class Products {
  private readonly api = inject(CatalogApi);
  private readonly content = inject(ContentApi);
  private readonly router = inject(Router);
  private readonly lastView = inject(LastCatalogView);
  private readonly params = toSignal(inject(ActivatedRoute).queryParamMap, { requireSync: true });

  protected readonly sorts = SORTS;
  protected readonly availability = AVAILABILITY;
  protected readonly filters = computed(() => readFilters((name) => this.params().get(name)), {
    // The same filters written differently must not ask the API again.
    equal: (a, b) => JSON.stringify(toQueryParams(a)) === JSON.stringify(toQueryParams(b)),
  });
  protected readonly filtered = computed(() => isFiltered(this.filters()));
  protected readonly filtersOpen = signal(false);

  /** A new request cancels the one still in flight. */
  protected readonly products = rxResource({
    params: () => this.filters(),
    stream: ({ params }) => this.api.products(params),
  });
  protected readonly result = computed(() =>
    this.products.hasValue() ? this.products.value() : null,
  );
  private readonly facetsResource = rxResource({ stream: () => this.api.facets() });
  protected readonly facets = computed(() =>
    this.facetsResource.hasValue() ? this.facetsResource.value() : null,
  );

  private readonly bannerResource = rxResource({
    stream: () => this.content.banner('PRODUCTS'),
  });
  protected readonly banner = computed(() =>
    this.bannerResource.hasValue() ? this.bannerResource.value() : null,
  );

  /** Category chosen in the form, before the filters are applied. */
  protected readonly category = linkedSignal(() => this.filters().categoryId ?? '');
  protected readonly attributes = computed(
    () =>
      this.facets()
        ?.categories.find((item) => item.id === this.category())
        ?.attributes.filter((item) => item.filterable) ?? [],
  );
  protected readonly attributeKey = linkedSignal(() => this.filters().attribute ?? '');
  protected readonly attribute = computed(
    () => this.attributes().find((item) => item.key === this.attributeKey()) ?? null,
  );

  constructor() {
    effect(() => (this.lastView.params = toQueryParams(this.filters())));
    usePageStatus(this.products);
    usePageSeo(() => {
      const { page } = this.filters();
      const filtered = isFiltered({ ...this.filters(), page: 1 });
      return {
        path: page > 1 ? `/productos?pagina=${page}` : '/productos',
        title: page > 1 ? `Productos · Página ${page} · CRT` : 'Productos y repuestos · CRT',
        description:
          'Productos y repuestos para motocicletas de Clínica Racing Team. Consulta por WhatsApp.',
        // Filter combinations are endless variations of the same list.
        noindex: filtered,
      };
    });
  }

  protected pageParams(page: number): Record<string, string> {
    return toQueryParams({ ...this.filters(), page });
  }

  protected apply(event: Event): void {
    event.preventDefault();
    const data = new FormData(event.target as HTMLFormElement);
    const filters = readFilters((name) => {
      const value = data.get(name);
      return typeof value === 'string' ? value : null;
    });
    this.filtersOpen.set(false);
    this.go(filters);
  }

  protected sortBy(value: string): void {
    const sort = SORTS.find((item) => item.param === value)?.api ?? 'recent';
    this.go({ ...this.filters(), sort, page: 1 });
  }

  protected sortValue(): string {
    return sortParam(this.filters().sort);
  }

  private go(filters: CatalogFilters): void {
    void this.router.navigate(['/productos'], { queryParams: toQueryParams(filters) });
  }
}
