/// <reference types="node" />
import {
  FetchBackend,
  HttpBackend,
  HttpErrorResponse,
  HttpEvent,
  HttpRequest,
  HttpResponse,
} from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, of, tap, throwError } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { environment } from '@env/environment';
import { originFrom } from './server-env';

const MAX_ENTRIES = 100;
/** Public responses only, so sharing them between visitors is safe. */
const cache = new Map<string, { expires: number; response: HttpResponse<unknown> }>();

/**
 * Where server rendering sends API calls: `CRT_API_ORIGIN`, never the host of the incoming
 * request. Only anonymous `/public/` reads leave the server. A short cache protects the backend
 * rate limit, which would otherwise see all visitors as one client.
 */
@Injectable()
export class ServerApiBackend implements HttpBackend {
  private readonly next = inject(FetchBackend);
  private readonly base = inject(API_BASE_URL);

  handle(request: HttpRequest<unknown>): Observable<HttpEvent<unknown>> {
    const target = new URL(request.url, 'http://ssr.invalid');
    if (!target.pathname.startsWith(`${this.base}/`)) return this.next.handle(request);

    const origin = originFrom(
      process.env['CRT_API_ORIGIN'] ??
        (environment.production ? undefined : 'http://127.0.0.1:3000'),
    );
    if (
      !origin ||
      request.method !== 'GET' ||
      !target.pathname.startsWith(`${this.base}/public/`)
    ) {
      return throwError(() => new HttpErrorResponse({ status: 503, url: request.url }));
    }

    const url = `${origin}${target.pathname}${target.search}`;
    const query = request.params.toString();
    const key = query ? `${url}?${query}` : url;
    const hit = cache.get(key);
    if (hit && hit.expires > Date.now()) return of(hit.response);

    const seconds = Number(process.env['CRT_SSR_CACHE_SECONDS'] ?? 30);
    return this.next.handle(request.clone({ url })).pipe(
      tap((event) => {
        if (!(event instanceof HttpResponse) || !(seconds > 0)) return;
        const oldest = cache.keys().next().value;
        if (cache.size >= MAX_ENTRIES && oldest !== undefined) cache.delete(oldest);
        cache.set(key, { expires: Date.now() + seconds * 1000, response: event });
      }),
    );
  }
}
