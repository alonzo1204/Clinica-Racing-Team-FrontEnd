import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, inject, provideBrowserGlobalErrorListeners } from '@angular/core';
import {
  provideClientHydration,
  withEventReplay,
  withHttpTransferCacheOptions,
} from '@angular/platform-browser';
import {
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
  withViewTransitions,
} from '@angular/router';
import { BASE_PATH } from '@api/generated/variables';
import { API_BASE_URL } from '@core/config/api-base-url';
import { handleViewTransition } from '@core/experience/view-transitions';
import { apiPath } from '@core/http/api-url';
import { authInterceptor } from '@core/http/auth.interceptor';
import { errorInterceptor } from '@core/http/error.interceptor';
import { resilienceInterceptor } from '@core/http/resilience.interceptor';
import { environment } from '@env/environment';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' }),
      withViewTransitions({
        skipInitialTransition: true,
        onViewTransitionCreated: handleViewTransition,
      }),
    ),
    provideClientHydration(
      withEventReplay(),
      // Private responses must never be serialised into server rendered HTML.
      withHttpTransferCacheOptions({
        filter: (req) =>
          !/^\/(admin|customer)\//.test(apiPath(req.url, environment.apiBaseUrl) ?? ''),
      }),
    ),
    provideHttpClient(
      withFetch(),
      // Order matters: errors (outermost), then auth, then timeout and retry per attempt.
      withInterceptors([errorInterceptor, authInterceptor, resilienceInterceptor]),
    ),
    { provide: BASE_PATH, useFactory: () => inject(API_BASE_URL) },
  ],
};
