import { Component, computed, inject, Injector, input, runInInjectionContext } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CrtButton } from '@shared/ui/button';
import { CrtEmptyState } from '@shared/ui/empty-state';
import { CrtErrorState } from '@shared/ui/error-state';
import { Can } from './can';
import { AdminDataTable } from './data-table';
import { adminMessage } from './errors';
import { AdminPageHeader } from './page-header';
import { CrtPagination } from '@shared/ui/pagination';
import { Resource } from './resource';

const PAGE_SIZE = 20;

/** Filters and page live in the URL, so going back from a record keeps the position. */
@Component({
  selector: 'app-admin-resource-list',
  imports: [
    RouterLink,
    Can,
    CrtButton,
    CrtEmptyState,
    CrtErrorState,
    AdminDataTable,
    AdminPageHeader,
    CrtPagination,
  ],
  template: `
    <app-admin-page-header [heading]="resource().title">
      <a *appCan="resource().manage" class="new" [routerLink]="[resource().path, 'nuevo']"
        >Crear {{ resource().singular }}</a
      >
    </app-admin-page-header>

    @if (resource().filters; as filters) {
      <form class="filters" role="search" (submit)="$event.preventDefault(); apply($event.target)">
        @for (filter of filters; track filter.key) {
          <div class="filter">
            <label [for]="'filter-' + filter.key">{{ filter.label }}</label>
            @if (filter.kind === 'search') {
              <input
                [id]="'filter-' + filter.key"
                type="search"
                maxlength="80"
                [name]="filter.key"
                [value]="query()[filter.key] ?? ''"
              />
            } @else {
              <select [id]="'filter-' + filter.key" [name]="filter.key">
                <option value="">Todos</option>
                @for (option of filter.options; track option.value) {
                  <option [value]="option.value" [selected]="query()[filter.key] === option.value">
                    {{ option.label }}
                  </option>
                }
              </select>
            }
          </div>
        }
        <button appCrtButton variant="secondary">Filtrar</button>
      </form>
    }

    @if (records.error()) {
      <app-crt-error-state heading="No se pudo cargar la lista">
        <p>{{ message(records.error()) }}</p>
        <button appCrtButton type="button" (click)="records.reload()">Reintentar</button>
      </app-crt-error-state>
    } @else if (records.isLoading()) {
      <p role="status">Cargando…</p>
    } @else {
      @if (items().length) {
        <app-admin-data-table
          [columns]="resource().columns"
          [rows]="items()"
          [base]="resource().path"
          [caption]="resource().title"
        />
      } @else {
        <app-crt-empty-state heading="Sin resultados">
          <p>No hay registros para mostrar con estos filtros.</p>
        </app-crt-empty-state>
      }
      <app-crt-pagination [page]="page()" [hasNext]="hasNext()" (go)="go($event)" />
    }
  `,
  styles: `
    .filters {
      display: flex;
      flex-wrap: wrap;
      align-items: end;
      gap: var(--crt-space-3);
      margin-bottom: var(--crt-space-4);
    }
    .filter {
      display: grid;
      gap: var(--crt-space-1);
      font-weight: 600;
    }
    .new {
      display: inline-flex;
      align-items: center;
      min-height: var(--crt-target-size);
      padding-inline: var(--crt-space-4);
      border-radius: var(--crt-radius-sm);
      background: var(--crt-racing-red-strong);
      color: var(--crt-white);
      font-weight: 600;
      text-decoration: none;
    }
  `,
})
export class ResourceList {
  readonly resource = input.required<Resource>();

  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly injector = inject(Injector);
  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });

  protected readonly message = adminMessage;
  protected readonly page = computed(() => Math.max(1, Number(this.params().get('page')) || 1));
  protected readonly query = computed<Record<string, string>>(() =>
    Object.fromEntries(
      (this.resource().filters ?? []).flatMap(({ key }) => {
        const value = this.params().get(key);
        return value ? [[key, value]] : [];
      }),
    ),
  );

  protected readonly records = rxResource({
    params: () => ({ resource: this.resource(), page: this.page(), filters: this.query() }),
    stream: ({ params: { resource, page, filters } }) =>
      runInInjectionContext(this.injector, () => resource.endpoint()).list({
        page,
        pageSize: PAGE_SIZE,
        filters,
      }),
  });
  protected readonly items = computed(() =>
    this.records.hasValue() ? this.records.value().items : [],
  );
  protected readonly hasNext = computed(() => this.items().length === PAGE_SIZE);

  protected apply(target: EventTarget | null): void {
    const data = new FormData(target as HTMLFormElement);
    const queryParams = Object.fromEntries(
      [...data.entries()].filter(([, value]) => String(value).trim()),
    );
    void this.router.navigate([], { relativeTo: this.route, queryParams });
  }

  protected go(page: number): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { page },
      queryParamsHandling: 'merge',
    });
  }
}
