import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';

describe('application routes', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter(routes)] }));

  it.each([
    ['/', 'Clínica Racing Team'],
    ['/account', 'Mi cuenta'],
    ['/admin', 'Administración'],
    ['/no-existe', 'Página no encontrada'],
  ])('lazy loads %s', async (url, heading) => {
    const harness = await RouterTestingHarness.create(url);

    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain(heading);
  });

  it.each(['/account/x', '/admin/x'])('keeps %s inside its own area', async (url) => {
    await RouterTestingHarness.create(url);

    expect(TestBed.inject(Router).url).toBe(url.replace('/x', ''));
  });
});
