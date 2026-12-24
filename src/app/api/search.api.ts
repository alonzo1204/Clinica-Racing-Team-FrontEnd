import { isPlatformServer } from '@angular/common';
import { HttpContext } from '@angular/common/http';
import { inject, Injectable, PLATFORM_ID } from '@angular/core';
import { map, Observable, of, tap } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { MAX_RETRIES } from '@core/http/api-context';
import { mapAll } from './content.mappers';
import { DefaultService } from './generated/search/api/default.service';
import { toSearchHit } from './search.mappers';
import { SearchPage } from './search.models';

const TTL_MS = 60_000;
const MAX_ENTRIES = 30;

/** Anonymous ranked search. Terms live only in memory, for a minute. */
@Injectable({ providedIn: 'root' })
export class SearchApi {
  private readonly api = inject(DefaultService);
  private readonly base = inject(API_BASE_URL);
  private readonly server = isPlatformServer(inject(PLATFORM_ID));
  private readonly cache = new Map<string, { expires: number; page: SearchPage }>();

  /** `term` must already be normalised. Unsubscribing cancels the request. */
  search(term: string, page: number, pageSize: number): Observable<SearchPage> {
    const key = JSON.stringify([term.toLowerCase(), page, pageSize]);
    const hit = this.cache.get(key);
    if (hit && hit.expires > Date.now()) return of(hit.page);
    // Interactive requests are not repeated: the visitor retries if they still want them.
    const context = new HttpContext().set(MAX_RETRIES, 0);
    return this.api.publicSearchGet(page, pageSize, term, 'body', false, { context }).pipe(
      map(({ data }) => ({
        items: mapAll(data.items, (dto) => toSearchHit(this.base, dto)),
        hasNext: data.items.length === pageSize,
      })),
      tap((result) => this.remember(key, result)),
    );
  }

  private remember(key: string, page: SearchPage): void {
    if (this.server) return;
    const oldest = this.cache.keys().next().value;
    if (this.cache.size >= MAX_ENTRIES && oldest !== undefined) this.cache.delete(oldest);
    this.cache.set(key, { expires: Date.now() + TTL_MS, page });
  }
}
