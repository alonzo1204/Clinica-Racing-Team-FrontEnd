import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { RouterLink } from '@angular/router';
import { CrtAlert } from '@shared/ui/alert';
import { AnimatedLogo } from '@shared/ui/animated-logo';
import { CrtBadge } from '@shared/ui/badge';
import { BrandLoader } from '@shared/ui/brand-loader';
import { CrtButton } from '@shared/ui/button';
import { CrtCard } from '@shared/ui/card';
import { CountUp } from '@shared/ui/count-up';
import { CrtDialog } from '@shared/ui/dialog';
import { CrtEmptyState } from '@shared/ui/empty-state';
import { CrtErrorState } from '@shared/ui/error-state';
import { ExperienceControls } from '@shared/ui/experience-controls';
import { RacingProgress } from '@shared/ui/racing-progress';
import { Reveal } from '@shared/ui/reveal';
import { CrtSectionHeading } from '@shared/ui/section-heading';
import { CrtSkeleton } from '@shared/ui/skeleton';
import { CrtToaster, ToastService } from '@shared/ui/toast';

/** Internal review page. It is not part of production builds. */
@Component({
  selector: 'app-design-system',
  imports: [
    RouterLink,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    AnimatedLogo,
    BrandLoader,
    CountUp,
    CrtAlert,
    CrtBadge,
    CrtButton,
    CrtCard,
    CrtDialog,
    CrtEmptyState,
    CrtErrorState,
    CrtSectionHeading,
    CrtSkeleton,
    CrtToaster,
    ExperienceControls,
    RacingProgress,
    Reveal,
  ],
  host: { class: 'layout', '[attr.data-theme]': 'theme()' },
  templateUrl: './design-system.html',
  styleUrl: './design-system.scss',
})
export class DesignSystem {
  protected readonly toasts = inject(ToastService);

  protected readonly theme = signal('dark');
  protected readonly themes = ['dark', 'customer', 'light'];
  protected readonly colors = [
    'racing-red',
    'performance-green',
    'carbon-black',
    'graphite',
    'titanium-silver',
    'ice-white',
    'danger-text',
    'success-text',
  ];
  protected readonly providers = ['Google', 'Facebook', 'Apple'];
  protected readonly progress = signal(40);
  protected readonly dialogOpen = signal(false);
  protected readonly replay = signal(0);

  protected ignite(): void {
    this.replay.update((run) => run + 1);
  }
}
