import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { ExperienceControls } from '@shared/ui/experience-controls';

@Component({
  selector: 'app-public-layout',
  imports: [RouterLink, RouterOutlet, ExperienceControls],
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
      <div class="layout__tools">
        <nav class="layout__nav" aria-label="Principal">
          <a routerLink="/account">Mi cuenta</a>
        </nav>
        <app-experience-controls />
      </div>
    </header>
    <main #content id="content" class="layout__main" tabindex="-1">
      <router-outlet />
    </main>
    <footer class="layout__footer">Clínica Racing Team</footer>
  `,
})
export class PublicLayout {}
