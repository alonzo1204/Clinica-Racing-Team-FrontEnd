import { provideHttpClient, withInterceptors, withXhr } from '@angular/common/http';
import { Provider, EnvironmentProviders } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { CheckoutApi } from '@api/checkout.api';
import { authInterceptor } from '@core/http/auth.interceptor';
import { errorInterceptor } from '@core/http/error.interceptor';
import { resilienceInterceptor } from '@core/http/resilience.interceptor';

/** XHR is only needed here, for real upload progress. */
export const checkoutProviders = (): (Provider | EnvironmentProviders)[] => [
  provideHttpClient(
    withXhr(),
    withInterceptors([errorInterceptor, authInterceptor, resilienceInterceptor]),
  ),
  CheckoutApi,
];

export interface Leavable {
  leaveWarning(): string | null;
}

export const leaveCheckoutGuard: CanDeactivateFn<Leavable> = (component) => {
  const warning = component.leaveWarning();
  return !warning || window.confirm(warning);
};
