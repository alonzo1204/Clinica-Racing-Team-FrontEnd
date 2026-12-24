import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterLink, RouterOutlet],
  host: { class: 'layout', 'data-theme': 'light' },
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
      <span class="layout__area">Administración</span>
    </header>
    <main #content id="content" class="layout__main" tabindex="-1">
      <router-outlet />
    </main>
  `,
})
export class AdminLayout {}
