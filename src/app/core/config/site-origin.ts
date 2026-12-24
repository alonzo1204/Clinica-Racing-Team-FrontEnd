import { inject, InjectionToken, makeStateKey, TransferState } from '@angular/core';

export const SITE_ORIGIN_KEY = makeStateKey<string | null>('crt-site-origin');

/**
 * Public origin used for canonical and social URLs, or `null` while no domain is configured.
 * The server reads it from its environment and hands it to the browser with the page.
 */
export const SITE_ORIGIN = new InjectionToken<string | null>('SITE_ORIGIN', {
  providedIn: 'root',
  factory: () => inject(TransferState).get(SITE_ORIGIN_KEY, null),
});
