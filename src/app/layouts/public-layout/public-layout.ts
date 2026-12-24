import {
  Component,
  computed,
  ElementRef,
  inject,
  signal,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { BusinessInfoStore } from '@core/content/business-info';
import { ExperienceControls } from '@shared/ui/experience-controls';
import { whatsappUrl } from '@shared/util/links';

/**
 * Also owns the styles shared by the public pages (hence no encapsulation): they travel with
 * the public area instead of the initial bundle.
 */
@Component({
  selector: 'app-public-layout',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, ExperienceControls],
  host: {
    class: 'layout public',
    'data-theme': 'dark',
    '(keydown.escape)': 'closeMenu()',
  },
  encapsulation: ViewEncapsulation.None,
  templateUrl: './public-layout.html',
  styleUrls: ['./public-layout.scss', './public-content.scss', './public-showcase.scss'],
})
export class PublicLayout {
  private readonly business = inject(BusinessInfoStore);
  private readonly toggle = viewChild.required<ElementRef<HTMLButtonElement>>('toggle');

  protected readonly menuOpen = signal(false);
  protected readonly info = this.business.info;
  protected readonly whatsapp = computed(() =>
    whatsappUrl(this.info()?.whatsapp, this.info()?.whatsappMessage),
  );
  protected readonly links = [
    { label: 'Inicio', path: '/' },
    { label: 'Motocicletas', path: '/motocicletas' },
    { label: 'Productos', path: '/productos' },
    { label: 'Servicios', path: '/servicios' },
    { label: 'Proyectos', path: '/proyectos' },
    { label: 'Galería', path: '/galeria' },
    { label: 'Nosotros', path: '/nosotros' },
    { label: 'Contacto', path: '/contacto' },
  ];

  constructor() {
    inject(Router)
      .events.pipe(takeUntilDestroyed())
      .subscribe((event) => {
        if (event instanceof NavigationEnd) this.menuOpen.set(false);
      });
  }

  protected closeMenu(): void {
    if (!this.menuOpen()) return;
    this.menuOpen.set(false);
    this.toggle().nativeElement.focus();
  }
}
