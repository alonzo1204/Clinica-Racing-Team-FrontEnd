import {
  afterNextRender,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  linkedSignal,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { SearchApi } from '@api/search.api';
import { groupHits, KIND_LABEL } from '@api/search.mappers';
import { SearchHit } from '@api/search.models';
import { MAX_TERM, MIN_TERM, normalizeTerm } from '@api/search.query';
import { userMessage } from '@core/http/api-error';
import { CrtButton } from '@shared/ui/button';
import { CrtMedia } from '@shared/ui/media';
import {
  catchError,
  combineLatest,
  distinctUntilChanged,
  map,
  Observable,
  of,
  startWith,
  switchMap,
  timer,
} from 'rxjs';

export const DEBOUNCE_MS = 300;
const SUGGESTIONS = 8;

type State =
  | { readonly status: 'idle' | 'loading' }
  | { readonly status: 'done'; readonly hits: readonly SearchHit[] }
  | { readonly status: 'error'; readonly message: string };

/** Global search as a modal combobox. Loaded only when somebody opens it. */
@Component({
  selector: 'app-search-panel',
  imports: [RouterLink, CrtButton, CrtMedia],
  templateUrl: './search-panel.html',
  styleUrl: './search-panel.scss',
})
export class SearchPanel {
  readonly open = model(false);

  private readonly api = inject(SearchApi);
  private readonly router = inject(Router);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');

  protected readonly maxLength = MAX_TERM;
  protected readonly labels = KIND_LABEL;
  protected readonly value = signal('');
  protected readonly term = computed(() => normalizeTerm(this.value()));
  private readonly attempt = signal(0);
  private readonly rendered = signal(false);

  /** `switchMap` drops the pending wait and the request of any older term. */
  private readonly state = toSignal(
    combineLatest([
      toObservable(this.term).pipe(distinctUntilChanged()),
      toObservable(this.attempt),
    ]).pipe(switchMap(([term]) => this.lookup(term))),
    { initialValue: { status: 'idle' } as State },
  );
  protected readonly status = computed(() => this.state().status);
  protected readonly message = computed(() => {
    const state = this.state();
    return state.status === 'error' ? state.message : null;
  });
  protected readonly groups = computed(() => {
    const state = this.state();
    return state.status === 'done' ? groupHits(state.hits) : [];
  });
  /** Options in the order they are read, for the arrow keys. */
  private readonly options = computed(() => this.groups().flatMap((group) => group.hits));
  protected readonly count = computed(() => this.options().length);
  /** Back to the field whenever the suggestions change. */
  protected readonly active = linkedSignal({ source: this.options, computation: () => -1 });
  protected readonly activeId = computed(() => {
    const hit = this.options()[this.active()];
    return hit ? optionId(hit) : null;
  });
  protected readonly optionId = optionId;

  constructor() {
    afterNextRender(() => this.rendered.set(true));
    effect(() => {
      if (!this.rendered()) return;
      const element = this.dialog().nativeElement;
      if (this.open() && !element.open) {
        // Test environments have no modal support.
        if (typeof element.showModal === 'function') element.showModal();
        else element.setAttribute('open', '');
        this.field().nativeElement.focus();
        this.field().nativeElement.select();
      } else if (!this.open() && element.open) {
        element.close?.();
      }
    });
  }

  protected type(value: string): void {
    this.value.set(value);
  }

  protected keydown(event: KeyboardEvent): void {
    const count = this.count();
    if (event.key === 'Escape') {
      event.preventDefault();
      this.close();
    } else if (event.key === 'Enter' && !event.isComposing) {
      event.preventDefault();
      const hit = this.options()[this.active()];
      if (hit) this.go(hit.target.path, hit.target.query);
      else if (this.term().length >= MIN_TERM) this.go('/buscar', { q: this.term() });
    } else if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && count) {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      const from = this.active();
      this.active.set(from < 0 && step < 0 ? count - 1 : (from + step + count) % count);
      const id = this.activeId();
      if (id)
        this.dialog().nativeElement.querySelector(`#${id}`)?.scrollIntoView?.({
          block: 'nearest',
        });
    }
  }

  protected retry(): void {
    this.attempt.update((value) => value + 1);
    this.field().nativeElement.focus();
  }

  protected close(): void {
    this.open.set(false);
  }

  private go(path: string, queryParams?: Readonly<Record<string, string>>): void {
    this.close();
    void this.router.navigate([path], { queryParams });
  }

  private lookup(term: string): Observable<State> {
    if (term.length < MIN_TERM) return of<State>({ status: 'idle' });
    return timer(DEBOUNCE_MS).pipe(
      switchMap(() => this.api.search(term, 1, SUGGESTIONS)),
      map((page): State => ({ status: 'done', hits: page.items })),
      catchError((error: unknown) => of<State>({ status: 'error', message: userMessage(error) })),
      startWith<State>({ status: 'loading' }),
    );
  }
}

const optionId = (hit: SearchHit) => `search-${hit.kind}-${hit.id}`;
