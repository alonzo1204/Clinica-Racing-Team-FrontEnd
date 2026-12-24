import { HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, defer, from, Observable, of, switchMap, throwError } from 'rxjs';
import { AdminSession } from '@core/auth/admin-session';
import { CustomerSession } from '@core/auth/customer-session';
import { API_BASE_URL } from '@core/config/api-base-url';
import { AUTH_MODE } from './api-context';
import { ApiError, isAuthenticationError } from './api-error';
import { apiPath, isSafeMethod } from './api-url';

export const CSRF_HEADER = 'X-CRT-CSRF';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const path = apiPath(req.url, inject(API_BASE_URL));
  if (path === null) return next(req);

  const realm = /^\/(admin|customer)\//.exec(path)?.[1];
  // Public endpoints need no cookies, even though both refresh cookies use Path=/.
  if (!realm) {
    const headers = req.headers.delete('Origin');
    return next(req.clone({ credentials: 'omit', headers }));
  }

  // The browser owns Origin; the generated client asks for it because the contract lists it.
  let headers = req.headers.delete('Origin').delete(CSRF_HEADER);
  if (!isSafeMethod(req.method)) headers = headers.set(CSRF_HEADER, '1');
  const request = req.clone({ headers });

  const mode = request.context.get(AUTH_MODE);
  // An explicit Authorization (future Guest / Purchase schemes) is never overwritten.
  if (mode === 'anonymous' || request.headers.has('Authorization')) return next(request);

  const session = realm === 'admin' ? inject(AdminSession) : inject(CustomerSession);
  const send = (token: string | null) => next(withToken(request, token));
  if (mode === 'attach-only') return send(session.accessToken());

  const attempt$ = defer(() => session.ensureFresh()).pipe(
    switchMap((token) =>
      send(token).pipe(
        catchError((error: unknown) => {
          if (!token || !isAuthenticationError(error)) return throwError(() => error);

          // Another request may have rotated the token already: do not refresh twice.
          const current = session.accessToken();
          const renewed$ = current && current !== token ? of(current) : from(session.refresh());
          return renewed$.pipe(
            switchMap((next) =>
              // Mutations are not replayed: the contract gives no idempotency guarantee.
              isSafeMethod(request.method) ? send(next) : throwError(() => error),
            ),
          );
        }),
      ),
    ),
  );
  return cancelOn(session.ended$, attempt$);
};

function withToken(req: HttpRequest<unknown>, token: string | null) {
  return token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
}

/** Fails pending requests as soon as their session ends. */
function cancelOn<T>(ended$: Observable<unknown>, source$: Observable<T>): Observable<T> {
  return new Observable<T>((subscriber) => {
    const ended = ended$.subscribe(() => subscriber.error(new ApiError('authentication', 401)));
    subscriber.add(ended);
    subscriber.add(source$.subscribe(subscriber));
  });
}
