import { isPlatformServer } from '@angular/common';
import { HttpContext } from '@angular/common/http';
import { inject, Injectable, PLATFORM_ID } from '@angular/core';
import { catchError, map, Observable, of, throwError } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { MAX_RETRIES, TIMEOUT_MS } from '@core/http/api-context';
import { toApiError } from '@core/http/api-error';
import { DefaultService } from './generated/raffles/api/default.service';
import { toPrizes, toRaffle, toResults, toTerms } from './raffle.mappers';
import {
  Prize,
  Raffle,
  RaffleFilter,
  RafflePage,
  RaffleResult,
  RaffleTerms,
} from './raffle.models';

/** Anonymous, read only raffle publications. */
@Injectable({ providedIn: 'root' })
export class RaffleApi {
  private readonly api = inject(DefaultService);
  private readonly base = inject(API_BASE_URL);
  private readonly server = isPlatformServer(inject(PLATFORM_ID));

  list({
    page = 1,
    pageSize = 12,
    state,
    featured,
  }: {
    page?: number;
    pageSize?: number;
    state?: RaffleFilter;
    featured?: boolean;
  } = {}): Observable<RafflePage> {
    return this.api
      .publicRafflesGet(
        page,
        pageSize,
        featured ? 'true' : undefined,
        state,
        'body',
        false,
        this.options(),
      )
      .pipe(
        map(({ data }) => ({
          items: data.items.flatMap((dto) => toRaffle(this.base, dto) ?? []),
          // The contract reports no total: a full page may have a next one.
          hasNext: data.items.length === pageSize,
        })),
      );
  }

  /** `null` when the raffle does not exist or is not public. */
  detail(slug: string): Observable<Raffle | null> {
    return optional(
      this.api
        .publicRafflesSlugGet(slug, 'body', false, this.options())
        .pipe(map(({ data }) => toRaffle(this.base, data))),
    );
  }

  prizes(slug: string): Observable<Prize[]> {
    return this.api
      .publicRafflesSlugPrizesGet(slug, 1, 100, 'body', false, this.options())
      .pipe(map(({ data }) => toPrizes(this.base, data.items)));
  }

  terms(slug: string): Observable<RaffleTerms | null> {
    return optional(
      this.api
        .publicRafflesSlugTermsGet(slug, 'body', false, this.options())
        .pipe(map(({ data }) => toTerms(data))),
    );
  }

  /** Empty until the organiser publishes them. */
  results(slug: string): Observable<RaffleResult[]> {
    return optional(
      this.api
        .publicRafflesSlugResultsGet(slug, 'body', false, this.options())
        .pipe(map(({ data }) => toResults(data.items))),
    ).pipe(map((items) => items ?? []));
  }

  private options() {
    const context = new HttpContext();
    if (this.server) context.set(TIMEOUT_MS, 4000).set(MAX_RETRIES, 0);
    return { context, transferCache: true };
  }
}

const optional = <T>(source: Observable<T>) =>
  source.pipe(
    catchError((error: unknown) =>
      toApiError(error).kind === 'not-found' ? of(null) : throwError(() => error),
    ),
  );
