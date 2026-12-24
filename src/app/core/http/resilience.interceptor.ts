import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { retry, throwError, timeout, TimeoutError, timer } from 'rxjs';
import { MAX_RETRIES, TIMEOUT_MS } from './api-context';
import { isSafeMethod } from './api-url';

const TRANSIENT = [0, 502, 503, 504];

/** Innermost interceptor: per-attempt timeout plus bounded retries for safe methods. */
export const resilienceInterceptor: HttpInterceptorFn = (req, next) => {
  const retries = isSafeMethod(req.method) ? req.context.get(MAX_RETRIES) : 0;

  return next(req).pipe(
    timeout(req.context.get(TIMEOUT_MS)),
    retry({
      count: retries,
      delay: (error: unknown, attempt) =>
        error instanceof TimeoutError ||
        (error instanceof HttpErrorResponse && TRANSIENT.includes(error.status))
          ? timer(300 * attempt)
          : throwError(() => error),
    }),
  );
};
