import { isPlatformBrowser } from '@angular/common';
import { Component, computed, inject, PLATFORM_ID } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MotorcycleSummary } from '@api/motorcycle.models';
import { SearchApi } from '@api/search.api';
import { groupHits } from '@api/search.mappers';
import { SearchHit } from '@api/search.models';
import { MAX_TERM, MIN_TERM, normalizeTerm } from '@api/search.query';
import { ProductSummary } from '@api/catalog.models';
import { CrtButton } from '@shared/ui/button';
import { CrtEmptyState } from '@shared/ui/empty-state';
import { CrtLoadState } from '@shared/ui/load-state';
import { CrtSectionHeading } from '@shared/ui/section-heading';
import { usePageSeo } from '../page';
import { MotorcycleCard } from '../parts/motorcycle-card';
import { ProductCard } from '../parts/product-card';

const PAGE_SIZE = 24;

/** Ranked results of one page, grouped by domain. Never indexed, never rendered with data. */
@Component({
  selector: 'app-search',
  imports: [
    RouterLink,
    CrtButton,
    CrtEmptyState,
    CrtLoadState,
    CrtSectionHeading,
    MotorcycleCard,
    ProductCard,
  ],
  templateUrl: './search.html',
})
export class Search {
  private readonly api = inject(SearchApi);
  private readonly router = inject(Router);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly params = toSignal(inject(ActivatedRoute).queryParamMap, { requireSync: true });

  protected readonly maxLength = MAX_TERM;
  protected readonly term = computed(() => normalizeTerm(this.params().get('q')));
  protected readonly short = computed(() => this.term().length < MIN_TERM);
  protected readonly page = computed(() => {
    const value = Number(this.params().get('pagina'));
    return Number.isInteger(value) && value > 1 && value <= 100_000 ? value : 1;
  });

  /** Browser only: crawlers must not spend the request budget on arbitrary terms. */
  protected readonly results = rxResource({
    params: () =>
      this.browser && !this.short() ? { term: this.term(), page: this.page() } : undefined,
    stream: ({ params }) => this.api.search(params.term, params.page, PAGE_SIZE),
  });
  protected readonly result = computed(() =>
    this.results.hasValue() ? this.results.value() : null,
  );
  protected readonly groups = computed(() => groupHits(this.result()?.items ?? []));

  constructor() {
    usePageSeo(() => ({ path: '/buscar', title: 'Buscar · CRT', noindex: true }));
  }

  protected submit(event: Event): void {
    event.preventDefault();
    const q = normalizeTerm(new FormData(event.target as HTMLFormElement).get('q') as string);
    void this.router.navigate(['/buscar'], { queryParams: q ? { q } : {} });
  }

  protected pageParams(page: number): Record<string, string> {
    return { q: this.term(), ...(page > 1 && { pagina: String(page) }) };
  }

  protected product(hit: SearchHit): ProductSummary {
    return {
      ...hit,
      name: hit.title,
      sku: hit.code,
      brand: null,
      category: null,
      available: hit.availability === 'AVAILABLE',
    };
  }

  protected motorcycle(hit: SearchHit): MotorcycleSummary {
    const availability = hit.availability;
    return {
      ...hit,
      brand: null,
      model: null,
      variant: null,
      year: null,
      condition: null,
      displacement: null,
      mileage: null,
      availability:
        availability === 'AVAILABLE' || availability === 'SOLD' ? availability : 'UNAVAILABLE',
    };
  }
}
