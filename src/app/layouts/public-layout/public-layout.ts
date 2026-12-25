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
import { SearchPanel } from '@features/public/search/search-panel';
import { ExperienceControls } from '@shared/ui/experience-controls';
import { whatsappUrl } from '@shared/util/links';
import { AnimatedLogo } from '@shared/ui/animated-logo';
import { CrossFlyers } from './cross-flyers';
import { PageBanner } from './page-banner';

/**
 * Also owns the styles shared by the public pages (hence no encapsulation): they travel with
 * the public area instead of the initial bundle.
 */
@Component({
  selector: 'app-public-layout',
  imports: [
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    ExperienceControls,
    SearchPanel,
    PageBanner,
    CrossFlyers,
    AnimatedLogo,
  ],
  host: {
    class: 'layout public',
    'data-theme': 'dark',
    '(keydown.escape)': 'closeMenu()',
    '(document:keydown)': 'shortcut($event)',
  },
  encapsulation: ViewEncapsulation.None,
  templateUrl: './public-layout.html',
  styleUrls: [
    './public-layout.scss',
    './public-content.scss',
    './public-showcase.scss',
    './public-vivid.scss',
    './public-header.scss',
  ],
})
export class PublicLayout {
  private readonly business = inject(BusinessInfoStore);
  private readonly toggle = viewChild.required<ElementRef<HTMLButtonElement>>('toggle');

  private readonly router = inject(Router);
  protected readonly url = signal(this.router.url);
  protected readonly menuOpen = signal(false);
  protected readonly searchOpen = signal(false);
  protected readonly info = this.business.info;
  protected readonly whatsapp = computed(() =>
    whatsappUrl(this.info()?.whatsapp, this.info()?.whatsappMessage),
  );
  /** Always visible on wide screens. */
  protected readonly links = [
    { label: 'Motocicletas', path: '/motocicletas' },
    { label: 'Productos', path: '/productos' },
    { label: 'Sorteos', path: '/sorteos' },
    { label: 'Servicios', path: '/servicios' },
  ];
  /** Behind "Más" on wide screens, each with its photograph. */
  protected readonly more = [
    { label: 'Inicio', path: '/', photo: 'race-track' },
    { label: 'Promociones', path: '/promociones', photo: 'exhaust' },
    { label: 'Proyectos', path: '/proyectos', photo: 'engine-classic' },
    { label: 'Galería', path: '/galeria', photo: 'race-side' },
    { label: 'Nosotros', path: '/nosotros', photo: 'road-gravel' },
    { label: 'Contacto', path: '/contacto', photo: 'road-valley' },
    { label: 'Mi cuenta', path: '/account', photo: 'helmet' },
  ];
  protected readonly moreOpen = signal(false);

  constructor() {
    this.router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (!(event instanceof NavigationEnd)) return;
      this.url.set(event.urlAfterRedirects);
      this.menuOpen.set(false);
      this.moreOpen.set(false);
      this.searchOpen.set(false);
    });
  }

  /** Without JavaScript, or in a new tab, the link leads to the search page. */
  protected openSearch(event: MouseEvent): void {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    // Safari does not focus what is clicked: the dialog returns the focus to what had it.
    (event.currentTarget as HTMLElement).focus();
    this.menuOpen.set(false);
    this.searchOpen.set(true);
  }

  /** Ctrl+K / Cmd+K, never while somebody is typing or another dialog is open. */
  protected shortcut(event: KeyboardEvent): void {
    if (event.key?.toLowerCase() !== 'k' || !(event.ctrlKey || event.metaKey)) return;
    if (event.altKey || event.shiftKey || event.defaultPrevented) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest?.('input, textarea, select, [contenteditable], dialog')) return;
    if (target?.ownerDocument.querySelector('dialog[open]')) return;
    event.preventDefault();
    this.searchOpen.set(true);
  }

  /** Tabbing or clicking away folds the "Más" panel. */
  protected leaveMore(event: FocusEvent): void {
    const area = event.currentTarget as HTMLElement;
    if (!area.contains(event.relatedTarget as Node | null)) this.moreOpen.set(false);
  }

  protected closeMenu(): void {
    this.moreOpen.set(false);
    if (!this.menuOpen()) return;
    this.menuOpen.set(false);
    this.toggle().nativeElement.focus();
  }
}
