import { Component, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { CustomerSession } from '@core/auth/customer-session';
import { SessionBar } from '../session-bar';

@Component({
  selector: 'app-customer-layout',
  imports: [RouterLink, RouterOutlet, SessionBar],
  host: { class: 'layout', 'data-theme': 'dark' },
  template: `
    <a class="skip-link" href="#content" (click)="$event.preventDefault(); content.focus()"
      >Saltar al contenido</a
    >
    <header class="layout__header">
      <a routerLink="/" class="layout__brand">
        <img
          src="assets/branding/logo-crt-320.webp"
          alt="Clínica Racing Team, ir al inicio"
          width="160"
          height="55"
        />
      </a>
      <span class="layout__area">Mi cuenta</span>
      <app-session-bar area="/account" [session]="session" />
    </header>
    <main #content id="content" class="layout__main" tabindex="-1">
      <router-outlet />
    </main>
  `,
})
export class CustomerLayout {
  protected readonly session = inject(CustomerSession);
}
