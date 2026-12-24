import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { dateTime } from '@shared/util/format';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** `ms` must be positive. Seconds appear only in the last hour. */
export function remainingLabel(ms: number): string {
  const part = (unit: number, size: number) => Math.floor((ms % size) / unit);
  if (ms >= DAY) return `${Math.floor(ms / DAY)} d ${part(HOUR, DAY)} h ${part(MINUTE, HOUR)} min`;
  if (ms >= HOUR) return `${Math.floor(ms / HOUR)} h ${part(MINUTE, HOUR)} min`;
  return `${part(MINUTE, HOUR)} min ${part(SECOND, MINUTE)} s`;
}

/**
 * Time left until a published end instant. The server prints only the date, so hydration never
 * depends on a clock. Reaching zero does not decide anything: `expired` asks the owner to check
 * the API again.
 */
@Component({
  selector: 'app-crt-countdown',
  template: `
    @if (endsOn(); as date) {
      <span class="date">{{ heading() }} {{ date }}</span>
      @if (left(); as ms) {
        @if (ms > 0) {
          <span class="left" role="timer">Quedan {{ label() }}</span>
        }
      }
      @if (over()) {
        <span class="left" role="status">El plazo publicado terminó.</span>
      }
    }
  `,
  styles: `
    :host {
      display: block;
    }
    span {
      display: block;
    }
    .date {
      color: var(--crt-text-muted);
      font-size: var(--crt-text-sm);
    }
    .left {
      font: 700 var(--crt-text-lg) var(--crt-font-display);
      font-variant-numeric: tabular-nums;
      text-transform: uppercase;
    }
  `,
})
export class CrtCountdown {
  /** ISO 8601 instant with its offset. */
  readonly endsAt = input.required<string>();
  /** What happens at that instant. */
  readonly heading = input('Termina el');
  /** Once per end instant. */
  readonly expired = output();

  /** `null` until the browser starts counting. */
  protected readonly left = signal<number | null>(null);
  protected readonly endsOn = computed(() => dateTime(this.endsAt()));
  protected readonly label = computed(() => remainingLabel(this.left() ?? 0));
  protected readonly over = computed(() => this.left() === 0);

  private readonly started = signal(false);
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    afterNextRender(() => this.started.set(true));
    effect(() => {
      const end = Date.parse(this.endsAt());
      if (this.started()) untracked(() => this.tick(end));
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  /** Wakes only when the text would change. */
  private tick(end: number): void {
    clearTimeout(this.timer);
    if (Number.isNaN(end)) return;
    const ms = Math.max(0, end - Date.now());
    this.left.set(ms);
    if (ms === 0) {
      this.expired.emit();
      return;
    }
    const step = ms > HOUR ? MINUTE : SECOND;
    this.timer = setTimeout(() => this.tick(end), ms % step || step);
  }
}
