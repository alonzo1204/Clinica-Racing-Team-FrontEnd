import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { emptyHome, serviceDto } from '../../../../testing/content';
import { fail, httpProviders, next, ok, settle } from '../../../../testing/http';
import { Home } from './home';

describe('home page', () => {
  async function render() {
    TestBed.configureTestingModule({ providers: [...httpProviders, provideRouter([])] });
    const fixture = TestBed.createComponent(Home);
    fixture.autoDetectChanges();
    return fixture;
  }

  async function answer(home: unknown) {
    (await next('/public/home')).flush(ok(home));
    (await next('/public/promotions?page=1&pageSize=6')).flush(ok({ items: [] }));
    (await next('/public/raffles?page=1&pageSize=3&featured=true')).flush(ok({ items: [] }));
    (await next('/public/settings')).flush(ok(emptyHome.settings));
    await settle();
  }

  const headings = (root: HTMLElement) =>
    [...root.querySelectorAll('h2')].map((heading) => heading.textContent?.trim());

  it('shows published content and the hero before any answer', async () => {
    const fixture = await render();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('h1')?.textContent).toContain('Clínica Racing Team');

    await answer({ ...emptyHome, services: [serviceDto] });
    await fixture.whenStable();

    expect(headings(root)).toContain('Servicios destacados');
    expect(headings(root)).not.toContain('Proyectos destacados');
  });

  it('omits every section without content', async () => {
    const fixture = await render();
    await answer(emptyHome);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;

    expect(root.textContent).toContain('Pronto publicaremos');
    // The fixed guide to raffles stays; no content section appears without content.
    expect(headings(root)).toEqual(['Así participas en un sorteo', 'Contacto']);
    expect(root.querySelector('#productos')).toBeNull();
  });

  it('keeps the page usable and offers a retry when the API fails', async () => {
    const fixture = await render();
    fail(await next('/public/home'), 500);
    (await next('/public/promotions?page=1&pageSize=6')).flush(ok({ items: [] }));
    (await next('/public/raffles?page=1&pageSize=3&featured=true')).flush(ok({ items: [] }));
    (await next('/public/settings')).flush(ok(emptyHome.settings));
    await settle();
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;

    expect(root.querySelector('[role="alert"]')).not.toBeNull();
    expect(root.textContent).not.toContain('internal detail');
    expect(root.querySelector('h1')).not.toBeNull();
  });
});
