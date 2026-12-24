import { DOCUMENT } from '@angular/common';
import { afterNextRender, Component, computed, inject, Injector } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map, distinctUntilChanged, skip } from 'rxjs';
import { ExperiencePreferencesService } from '@core/experience/experience-preferences';
import { BrandLoader } from '@shared/ui/brand-loader';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, BrandLoader],
  template: `
    @if (checkingSession()) {
      <app-brand-loader label="Comprobando sesión…" />
    }
    <router-outlet />
  `,
})
export class App {
  private readonly router = inject(Router);

  /** First load of a private URL: guards are waiting for the session to be restored. */
  protected readonly checkingSession = computed(() => {
    const navigation = this.router.currentNavigation();
    return (
      !!navigation &&
      !this.router.navigated &&
      /^\/(admin|account)/.test(navigation.initialUrl.toString())
    );
  });

  constructor() {
    // Created at startup so mode and motion apply to every page.
    inject(ExperiencePreferencesService);
    const document = inject(DOCUMENT);
    const injector = inject(Injector);

    // After a page change, move focus to the content unless the page already placed it there.
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        map((event) => event.urlAfterRedirects.split(/[?#]/)[0]),
        distinctUntilChanged(),
        skip(1),
        takeUntilDestroyed(),
      )
      .subscribe(() =>
        afterNextRender(
          () => {
            const main = document.getElementById('content');
            if (main && !main.contains(document.activeElement)) main.focus({ preventScroll: true });
          },
          { injector },
        ),
      );
  }
}
