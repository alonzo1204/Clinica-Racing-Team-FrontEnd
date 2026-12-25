import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { AdminConfirmDialog } from './confirm';
import { AdminSession } from '@core/auth/admin-session';
import { CrtButton } from '@shared/ui/button';
import { ExperienceControls } from '@shared/ui/experience-controls';
import { SessionBar } from '../session-bar';
import { ADMIN_NAV } from './admin-nav';
import { AdminHelp } from './admin-help';

@Component({
  selector: 'app-admin-layout',
  imports: [
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    SessionBar,
    ExperienceControls,
    CrtButton,
    AdminConfirmDialog,
    AdminHelp,
  ],
  host: { class: 'layout', 'data-theme': 'light' },
  templateUrl: './admin-layout.html',
  styleUrl: './admin-layout.scss',
})
export class AdminLayout {
  protected readonly session = inject(AdminSession);
  private readonly router = inject(Router);

  /** Mobile drawer and desktop collapse are independent. */
  protected readonly menuOpen = signal(false);
  protected readonly collapsed = signal(false);

  protected readonly groups = computed(() =>
    ADMIN_NAV.map(({ group, links }) => ({
      group,
      links: links.filter((link) => link.read.some((p) => this.session.has(p))),
    })).filter(({ links }) => links.length),
  );

  protected readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
      startWith(this.router.url),
    ),
    { requireSync: true },
  );

  protected readonly breadcrumbs = computed(() => {
    const path = this.url().split(/[?#]/)[0];
    for (const { group, links } of ADMIN_NAV) {
      const link = links.find((l) => path === l.path || path.startsWith(`${l.path}/`));
      if (!link) continue;
      const rest = path.slice(link.path.length + 1);
      return [
        { label: group },
        { label: link.label, path: rest ? link.path : undefined },
        ...(rest ? [{ label: rest === 'nuevo' ? 'Nuevo' : 'Detalle' }] : []),
      ] as { label: string; path?: string }[];
    }
    return [];
  });
}
