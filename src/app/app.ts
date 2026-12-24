import { Component, computed, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `
    @if (checkingSession()) {
      <p class="boot" role="status">Comprobando sesión…</p>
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
}
