import { isPlatformServer } from '@angular/common';
import { HttpContext } from '@angular/common/http';
import { inject, Injectable, PLATFORM_ID } from '@angular/core';
import { catchError, forkJoin, map, Observable, of, shareReplay, throwError } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { MAX_RETRIES, TIMEOUT_MS } from '@core/http/api-context';
import { toApiError } from '@core/http/api-error';
import { toBrand, toCategory, toProduct, toRelated } from './catalog.mappers';
import { Facets, Product, ProductPage, ProductSummary } from './catalog.models';
import { CatalogFilters, PAGE_SIZE } from './catalog.query';
import { mapAll } from './content.mappers';
import { DefaultService } from './generated/catalog/api/default.service';

const RELATED = 4;

/** Anonymous, read only product catalogue. Lives in the lazy catalogue chunks. */
@Injectable({ providedIn: 'root' })
export class CatalogApi {
  private readonly api = inject(DefaultService);
  private readonly base = inject(API_BASE_URL);
  private readonly server = isPlatformServer(inject(PLATFORM_ID));
  private cachedFacets: Observable<Facets> | null = null;

  products(filters: CatalogFilters): Observable<ProductPage> {
    return this.api
      .publicProductsGet(
        filters.page,
        PAGE_SIZE,
        filters.brandId,
        filters.categoryId,
        filters.q,
        filters.availability,
        undefined,
        filters.minPrice,
        filters.maxPrice,
        undefined,
        filters.sort,
        filters.attribute,
        filters.value,
        'body',
        false,
        this.options(),
      )
      .pipe(
        map(({ data }) => ({
          items: mapAll(data.items, (dto) => toProduct(this.base, dto)),
          hasNext: data.items.length === PAGE_SIZE,
        })),
      );
  }

  /** `null` when the product is not published (404). */
  product(slug: string): Observable<Product | null> {
    return this.api.publicProductsSlugGet(slug, 'body', false, this.options()).pipe(
      map(({ data }) => toProduct(this.base, data)),
      catchError((error: unknown) =>
        toApiError(error).kind === 'not-found' ? of(null) : throwError(() => error),
      ),
    );
  }

  related(slug: string): Observable<readonly ProductSummary[]> {
    return this.api
      .publicProductsSlugRelatedGet(slug, RELATED, 'body', false, this.options())
      .pipe(map(({ data }) => mapAll(data.items, (dto) => toRelated(this.base, dto))));
  }

  /** Brands and categories change rarely and count against the rate limit: asked once. */
  facets(): Observable<Facets> {
    this.cachedFacets ??= forkJoin({
      brands: this.api.publicProductsBrandsGet(1, 100, 'body', false, this.options()),
      categories: this.api.publicProductsCategoriesGet(1, 100, 'body', false, this.options()),
    }).pipe(
      map(({ brands, categories }) => ({
        brands: mapAll(brands.data.items, toBrand),
        categories: mapAll(categories.data.items, toCategory),
      })),
      catchError((error: unknown) => {
        this.cachedFacets = null;
        return throwError(() => error);
      }),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    return this.cachedFacets;
  }

  /** A slow backend must not hold the server rendered response. */
  private options() {
    const context = new HttpContext();
    if (this.server) context.set(TIMEOUT_MS, 4000).set(MAX_RETRIES, 0);
    return { context };
  }
}
