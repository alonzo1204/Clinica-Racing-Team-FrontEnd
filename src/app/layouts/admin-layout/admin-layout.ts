import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AdminSession } from '@core/auth/admin-session';
import { CrtButton } from '@shared/ui/button';
import { ExperienceControls } from '@shared/ui/experience-controls';
import { SessionBar } from '../session-bar';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, SessionBar, ExperienceControls, CrtButton],
  host: { class: 'layout', 'data-theme': 'light' },
  templateUrl: './admin-layout.html',
  styleUrl: './admin-layout.scss',
})
export class AdminLayout {
  protected readonly session = inject(AdminSession);
  protected readonly menuOpen = signal(false);
}
