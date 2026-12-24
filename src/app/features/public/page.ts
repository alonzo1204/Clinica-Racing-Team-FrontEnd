import { isPlatformServer } from '@angular/common';
import { DestroyRef, effect, inject, PLATFORM_ID, Resource, RESPONSE_INIT } from '@angular/core';
import { BusinessInfo } from '@api/content.models';
import { PageSeo, Seo } from '@core/seo/seo';

/** Keeps the head in step with the page data. Call from a constructor. */
export function usePageSeo(page: () => PageSeo): void {
  const seo = inject(Seo);
  effect(() => seo.set(page()));
  inject(DestroyRef).onDestroy(() => seo.clear());
}

/**
 * Honest status for server rendered pages: 404 when the content does not exist (`null`) and 503
 * when it could not be loaded. Call from a constructor.
 */
export function usePageStatus(resource: Resource<unknown>, { missingIsEmpty = false } = {}): void {
  const response = inject(RESPONSE_INIT, { optional: true });
  if (!isPlatformServer(inject(PLATFORM_ID))) return;
  effect(() => {
    const failed = !!resource.error();
    const missing =
      !missingIsEmpty && !failed && !resource.isLoading() && resource.value() === null;
    if (response && (failed || missing)) response.status = failed ? 503 : 404;
  });
}

export function businessData(info: BusinessInfo | null): Record<string, unknown> | null {
  if (!info?.name || (!info.address && !info.phones.length)) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'AutomotiveBusiness',
    name: info.name,
    ...(info.description && { description: info.description }),
    ...(info.address && { address: info.address }),
    ...(info.phones.length && { telephone: info.phones[0] }),
    ...(info.email && { email: info.email }),
    ...(info.social.length && { sameAs: info.social.map((item) => item.url) }),
  };
}
