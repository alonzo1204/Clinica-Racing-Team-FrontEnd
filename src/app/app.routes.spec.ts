import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, Routes } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AdminSession } from '@core/auth/admin-session';
import { adminAuthGuard, permissionGuard } from '@core/auth/guards';
import { adminMe, fail, grant, httpProviders, next } from '../testing/http';
import { routes } from './app.routes';

function setup(table: Routes = routes) {
  TestBed.configureTestingModule({ providers: [httpProviders, provideRouter(table)] });
}

const url = () => TestBed.inject(Router).url;

async function visit(path: string, realm: 'admin' | 'customer', status: number) {
  const harness = await RouterTestingHarness.create();
  const done = harness.navigateByUrl(path);
  fail(await next(`/${realm}/auth/refresh`), status);
  await done;
  return harness.routeNativeElement?.textContent;
}

describe('application routes', () => {
  it.each([
    ['/', 'Clínica Racing Team'],
    ['/no-existe', 'Página no encontrada'],
  ])('lazy loads %s without any session request', async (path, heading) => {
    setup();
    const harness = await RouterTestingHarness.create(path);

    expect(harness.routeNativeElement?.querySelector('h1')?.textContent).toContain(heading);
  });

  it.each([
    ['/admin', 'admin', '/admin/login?returnUrl=%2Fadmin', 'Acceso administrativo'],
    ['/admin/forbidden', 'admin', '/admin/login?returnUrl=%2Fadmin%2Fforbidden', 'Acceso'],
    ['/account', 'customer', '/account/login?returnUrl=%2Faccount', 'Ingresa a tu cuenta'],
  ] as const)('sends an anonymous visitor from %s to login', async (path, realm, target, text) => {
    setup();

    expect(await visit(path, realm, 401)).toContain(text);
    expect(url()).toBe(target);
  });

  it('shows the unavailable page on an outage instead of logging the user out', async () => {
    setup();

    expect(await visit('/admin', 'admin', 500)).toContain('temporalmente no disponible');
    expect(url()).toBe('/admin/unavailable?returnUrl=%2Fadmin');
  });

  it('accepts an accessible login form and blocks an empty submit', async () => {
    setup();
    await visit('/admin/login', 'admin', 401);
    const root = document.body;

    expect(root.querySelector('input[autocomplete="username"]')).not.toBeNull();
    expect(root.querySelector('input[autocomplete="current-password"]')).not.toBeNull();
    root.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    TestBed.tick();
    expect(root.querySelectorAll('mat-error')).toHaveLength(2);
  });
});

describe('permissionGuard', () => {
  @Component({ template: '{{ name }}' })
  class Page {
    readonly name = inject(AdminSession).profile()?.id;
  }

  const table: Routes = [
    { path: 'admin/forbidden', component: Page },
    { path: 'admin/x', component: Page, canActivate: [adminAuthGuard, permissionGuard('x.read')] },
  ];

  it.each([
    [['x.read'], '/admin/x'],
    [['other'], '/admin/forbidden'],
  ])('with permissions %j lands on %s', async (permissions, expected) => {
    setup(table);
    const harness = await RouterTestingHarness.create();
    const done = harness.navigateByUrl('/admin/x');
    (await next('/admin/auth/refresh')).flush(grant('t1'));
    (await next('/admin/auth/me')).flush(adminMe(permissions));
    await done;

    expect(url()).toBe(expected);
  });
});
