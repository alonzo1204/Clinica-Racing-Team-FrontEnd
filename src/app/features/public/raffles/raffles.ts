import { Component, computed, inject } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { RaffleApi } from '@api/raffle.api';
import { RAFFLE_FILTERS, RaffleFilter } from '@api/raffle.models';
import { SITE_ORIGIN } from '@core/config/site-origin';
import { CrtEmptyState } from '@shared/ui/empty-state';
import { CrtLoadState } from '@shared/ui/load-state';
import { CrtSectionHeading } from '@shared/ui/section-heading';
import { usePageSeo, usePageStatus } from '../page';
import { RaffleCard } from '../parts/raffle-card';
import { breadcrumbs } from './breadcrumbs';

const LABELS: Record<RaffleFilter, string> = {
  OPEN: 'Abiertos',
  SCHEDULED: 'Próximos',
  PAUSED: 'En pausa',
  SALES_CLOSED: 'Venta cerrada',
};

@Component({
  selector: 'app-raffles',
  imports: [RouterLink, CrtEmptyState, CrtLoadState, CrtSectionHeading, RaffleCard],
  template: `
    <nav class="breadcrumbs" aria-label="Ruta de navegación">
      <ol>
        <li><a routerLink="/">Inicio</a></li>
        <li aria-current="page">Sorteos</li>
      </ol>
    </nav>

    <app-crt-section-heading [level]="1" heading="Sorteos">
      <p class="lead">Premios, fechas y condiciones tal como los publica el organizador.</p>
    </app-crt-section-heading>

    <nav class="actions" aria-label="Filtrar sorteos">
      @for (filter of filters; track filter.value) {
        <a
          class="cta cta--secondary"
          routerLink="/sorteos"
          [queryParams]="filter.value ? { estado: filter.value } : {}"
          [attr.aria-current]="filter.value === state() ? 'page' : null"
          >{{ filter.label }}</a
        >
      }
    </nav>

    <section aria-labelledby="raffles-title" [attr.aria-busy]="raffles.isLoading()">
      <h2 id="raffles-title" class="crt-sr-only">Sorteos publicados</h2>
      @if (!result() || raffles.error()) {
        <app-crt-load-state [resource]="raffles" />
      }
      @if (result(); as data) {
        @if (data.items.length) {
          <ul class="cards">
            @for (raffle of data.items; track raffle.id) {
              <li><app-raffle-card [raffle]="raffle" (expired)="recheck($event)" /></li>
            }
          </ul>
        } @else {
          <app-crt-empty-state heading="No hay sorteos para mostrar">
            <p>Vuelve pronto para ver los próximos.</p>
          </app-crt-empty-state>
        }
        @if (page() > 1 || data.hasNext) {
          <nav class="pagination" aria-label="Paginación">
            @if (page() > 1) {
              <a
                class="cta cta--secondary"
                routerLink="/sorteos"
                [queryParams]="pageParams(page() - 1)"
                rel="prev"
                >Anterior</a
              >
            }
            <span>Página {{ page() }}</span>
            @if (data.hasNext) {
              <a
                class="cta cta--secondary"
                routerLink="/sorteos"
                [queryParams]="pageParams(page() + 1)"
                rel="next"
                >Siguiente</a
              >
            }
          </nav>
        }
      }
    </section>
  `,
  styles: `
    [aria-current='page'].cta {
      border-color: var(--crt-accent);
    }
  `,
})
export class Raffles {
  private readonly api = inject(RaffleApi);
  private readonly siteOrigin = inject(SITE_ORIGIN);
  private readonly params = toSignal(inject(ActivatedRoute).queryParamMap, { requireSync: true });
  private readonly checked = new Set<string>();

  protected readonly filters = [
    { value: undefined, label: 'Todos' },
    ...RAFFLE_FILTERS.map((value) => ({ value, label: LABELS[value] })),
  ];
  protected readonly state = computed(() =>
    RAFFLE_FILTERS.find((value) => value === this.params().get('estado')),
  );
  protected readonly page = computed(() => {
    const value = Number(this.params().get('pagina'));
    return Number.isInteger(value) && value > 1 && value <= 100_000 ? value : 1;
  });
  protected readonly raffles = rxResource({
    params: () => ({ page: this.page(), state: this.state() }),
    stream: ({ params }) => this.api.list(params),
  });
  protected readonly result = computed(() =>
    this.raffles.hasValue() ? this.raffles.value() : null,
  );

  constructor() {
    usePageStatus(this.raffles);
    usePageSeo(() => ({
      path: '/sorteos',
      title: 'Sorteos · CRT',
      description: 'Sorteos publicados por Clínica Racing Team: premios, fechas y condiciones.',
      noindex: !!this.state() || this.page() > 1,
      structuredData: this.siteOrigin
        ? breadcrumbs(this.siteOrigin, ['Sorteos', '/sorteos'])
        : null,
    }));
  }

  protected pageParams(page: number) {
    const estado = this.state();
    return { ...(estado && { estado }), ...(page > 1 && { pagina: page }) };
  }

  /** Reaching a published instant only means "ask again". Once per raffle. */
  protected recheck(id: string): void {
    if (this.checked.has(id)) return;
    this.checked.add(id);
    this.raffles.reload();
  }
}
