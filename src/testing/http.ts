import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
  TestRequest,
} from '@angular/common/http/testing';
import { EnvironmentProviders, Provider } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { authInterceptor } from '@core/http/auth.interceptor';
import { errorInterceptor } from '@core/http/error.interceptor';
import { resilienceInterceptor } from '@core/http/resilience.interceptor';

export const httpProviders: (Provider | EnvironmentProviders)[] = [
  provideHttpClient(withInterceptors([errorInterceptor, authInterceptor, resilienceInterceptor])),
  provideHttpClientTesting(),
];

/** Lets pending promise chains run. */
export const settle = () => new Promise<void>((resolve) => setTimeout(resolve));

export async function next(path: string): Promise<TestRequest> {
  // Waits for the request: lazy routes take more than one tick to load the first time.
  const controller = TestBed.inject(HttpTestingController);
  return vi.waitFor(() => controller.expectOne(`/api/v1${path}`), { interval: 5 });
}

export const none = async (path: string) => {
  await settle();
  TestBed.inject(HttpTestingController).expectNone(`/api/v1${path}`);
};

export const ok = (data: unknown) => ({ success: true, data, meta: {} });
export const grant = (accessToken: string, expiresIn = 300) => ok({ accessToken, expiresIn });
export const adminMe = (permissions: string[] = []) =>
  ok({ id: 'a1', emailVerified: true, phoneVerified: false, permissions });
export const customerMe = ok({ id: 'c1', firstName: 'Ana', lastName: 'Prueba' });

export const fail = (request: TestRequest, status: number) =>
  request.flush(
    { success: false, error: { code: 'X', message: 'internal detail' }, requestId: 'r' },
    { status, statusText: 'Error' },
  );
