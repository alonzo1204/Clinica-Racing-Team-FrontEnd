import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminSession } from '@core/auth/admin-session';
import { ADMIN_NAV } from '@layouts/admin-layout/admin-nav';
import { AdminPageHeader } from '../shared/page-header';

/**
 * Quick access only: the list endpoints report no totals and the analytics endpoints belong to
 * a later stage, so no figures are shown rather than estimating them.
 */
@Component({
  selector: 'app-admin-dashboard',
  imports: [RouterLink, AdminPageHeader],
  template: `
    <app-admin-page-header heading="Administración" />
    @if (groups().length) {
      <p>Elige qué quieres gestionar. Los cambios se ven en la web al publicarlos.</p>
      @for (group of groups(); track group.group) {
        <h2>{{ group.group }}</h2>
        <ul>
          @for (link of group.links; track link.path) {
            <li>
              <a [routerLink]="link.path">{{ link.label }}</a>
            </li>
          }
        </ul>
      }
    } @else {
      <p>Tu cuenta no tiene permisos sobre ningún módulo del panel.</p>
    }
  `,
  styles: `
    ul {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
      gap: var(--crt-space-3);
      padding: 0;
      list-style: none;
    }
    a {
      display: flex;
      align-items: center;
      min-height: 4rem;
      padding-inline: var(--crt-space-4);
      border: var(--crt-border-width) solid var(--crt-border);
      border-left: var(--crt-accent-width) solid var(--crt-accent);
      border-radius: var(--crt-radius-md);
      background: var(--crt-surface-raised);
      font-weight: 600;
      text-decoration: none;
    }
  `,
})
export class AdminDashboard {
  private readonly session = inject(AdminSession);
  protected readonly groups = computed(() =>
    ADMIN_NAV.map(({ group, links }) => ({
      group,
      links: links.filter((link) => link.read.some((p) => this.session.has(p))),
    })).filter(({ links }) => links.length),
  );
}
