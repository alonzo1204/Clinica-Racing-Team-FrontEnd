import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { CustomerSession } from '@core/auth/customer-session';
import { ExperienceControls } from '@shared/ui/experience-controls';
import { SessionBar } from '../session-bar';

@Component({
  selector: 'app-customer-layout',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, SessionBar, ExperienceControls],
  host: { class: 'layout', 'data-theme': 'customer' },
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
      @if (session.isAuthenticated()) {
        <nav class="layout__nav" aria-label="Mi cuenta">
          <a
            routerLink="/account"
            routerLinkActive="is-active"
            ariaCurrentWhenActive="page"
            [routerLinkActiveOptions]="{ exact: true }"
            >Resumen</a
          >
          <a routerLink="/account/compras" routerLinkActive="is-active">Compras</a>
          <a routerLink="/account/tickets" routerLinkActive="is-active">Boletos</a>
          <a routerLink="/account/verificacion" routerLinkActive="is-active">Verificación</a>
          <a routerLink="/account/seguridad" routerLinkActive="is-active">Seguridad</a>
        </nav>
      }
      <div class="layout__tools">
        <app-experience-controls />
        <app-session-bar area="/account" [session]="session" />
      </div>
    </header>
    <main #content id="content" class="layout__main" tabindex="-1">
      <router-outlet />
    </main>
    <footer class="layout__footer">Clínica Racing Team</footer>
  `,
})
export class CustomerLayout {
  protected readonly session = inject(CustomerSession);
}
