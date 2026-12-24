import { isPlatformServer } from '@angular/common';
import { HttpContext } from '@angular/common/http';
import { inject, Injectable, PLATFORM_ID } from '@angular/core';
import { catchError, forkJoin, map, Observable, of, shareReplay, throwError } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { MAX_RETRIES, TIMEOUT_MS } from '@core/http/api-context';
import { toApiError } from '@core/http/api-error';
import { mapAll } from './content.mappers';
import { DefaultService } from './generated/motorcycles/api/default.service';
import { toBrand, toModel, toMotorcycle, toRelated, toSegment } from './motorcycle.mappers';
import { Motorcycle, MotorcyclePage, MotorcycleSummary, ShowroomFacets } from './motorcycle.models';
import { PAGE_SIZE, ShowroomFilters } from './motorcycle.query';

const RELATED = 3;

/** Anonymous, read only showroom. Lives in the lazy showroom chunks. */
@Injectable({ providedIn: 'root' })
export class MotorcycleApi {
  private readonly api = inject(DefaultService);
  private readonly base = inject(API_BASE_URL);
  private readonly server = isPlatformServer(inject(PLATFORM_ID));
  private cachedFacets: Observable<ShowroomFacets> | null = null;

  list(filters: ShowroomFilters): Observable<MotorcyclePage> {
    return this.api
      .publicMotorcyclesGet(
        filters.page,
        PAGE_SIZE,
        filters.brandId,
        filters.segment,
        filters.modelId,
        filters.condition,
        filters.availability,
        undefined,
        filters.q,
        filters.minYear,
        filters.maxYear,
        filters.minCc,
        filters.maxCc,
        filters.minMileage,
        filters.maxMileage,
        filters.minPrice,
        filters.maxPrice,
        undefined,
        filters.sort,
        'body',
        false,
        this.options(),
      )
      .pipe(
        map(({ data }) => ({
          items: mapAll(data.items, (dto) => toMotorcycle(this.base, dto)),
          hasNext: data.items.length === PAGE_SIZE,
        })),
      );
  }

  /** `null` when the motorcycle is not published (404). */
  motorcycle(slug: string): Observable<Motorcycle | null> {
    return this.api.publicMotorcyclesSlugGet(slug, 'body', false, this.options()).pipe(
      map(({ data }) => toMotorcycle(this.base, data)),
      catchError((error: unknown) =>
        toApiError(error).kind === 'not-found' ? of(null) : throwError(() => error),
      ),
    );
  }

  related(slug: string): Observable<readonly MotorcycleSummary[]> {
    return this.api
      .publicMotorcyclesSlugRelatedGet(slug, RELATED, 'body', false, this.options())
      .pipe(map(({ data }) => mapAll(data.items, (dto) => toRelated(this.base, dto))));
  }

  /** Brands, models and segments change rarely and count against the rate limit: asked once. */
  facets(): Observable<ShowroomFacets> {
    this.cachedFacets ??= forkJoin({
      brands: this.api.publicMotorcyclesBrandsGet(1, 100, 'body', false, this.options()),
      models: this.api.publicMotorcyclesModelsGet(
        1,
        100,
        undefined,
        undefined,
        'body',
        false,
        this.options(),
      ),
      segments: this.api.publicMotorcyclesSegmentsGet(1, 100, 'body', false, this.options()),
    }).pipe(
      map(({ brands, models, segments }) => ({
        brands: mapAll(brands.data.items, toBrand),
        models: mapAll(models.data.items, toModel),
        segments: mapAll(segments.data.items, toSegment),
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
