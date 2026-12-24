import { Component, DestroyRef, inject, Injectable, signal } from '@angular/core';

export interface Toast {
  id: number;
  message: string;
  tone: 'success' | 'danger';
}

const DISMISS_MS = 6000;

@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly items = signal<Toast[]>([]);
  private readonly timers = new Map<number, ReturnType<typeof setTimeout>>();
  private nextId = 0;
  readonly toasts = this.items.asReadonly();

  constructor() {
    inject(DestroyRef).onDestroy(() => this.timers.forEach(clearTimeout));
  }

  /** Errors stay until dismissed; confirmations leave on their own. */
  show(message: string, tone: Toast['tone'] = 'success'): number {
    const id = this.nextId++;
    this.items.update((items) => [...items.slice(-2), { id, message, tone }]);
    if (tone === 'success')
      this.timers.set(
        id,
        setTimeout(() => this.dismiss(id), DISMISS_MS),
      );
    return id;
  }

  dismiss(id: number): void {
    clearTimeout(this.timers.get(id));
    this.timers.delete(id);
    this.items.update((items) => items.filter((toast) => toast.id !== id));
  }
}

/** Place once in the area that emits toasts. */
@Component({
  selector: 'app-crt-toaster',
  host: { role: 'status' },
  template: `
    @for (toast of service.toasts(); track toast.id) {
      <div class="toast crt-rise-in" [class.danger]="toast.tone === 'danger'">
        <span>{{ toast.message }}</span>
        <button type="button" aria-label="Descartar aviso" (click)="service.dismiss(toast.id)">
          ×
        </button>
      </div>
    }
  `,
  styles: `
    :host {
      position: fixed;
      right: var(--crt-space-4);
      bottom: var(--crt-space-4);
      z-index: var(--crt-z-toast);
      display: grid;
      gap: var(--crt-space-2);
      max-width: calc(100vw - 2rem);
    }
    .toast {
      display: flex;
      align-items: center;
      gap: var(--crt-space-4);
      padding: var(--crt-space-2) var(--crt-space-2) var(--crt-space-2) var(--crt-space-4);
      border-left: 4px solid var(--crt-success-text);
      border-radius: var(--crt-radius-sm);
      background: var(--crt-surface-raised);
      color: var(--crt-text);
      box-shadow: var(--crt-shadow-2);
    }
    .danger {
      border-color: var(--crt-danger-text);
    }
    button {
      width: var(--crt-target-size);
      height: var(--crt-target-size);
      border: 0;
      background: none;
      color: inherit;
      font-size: var(--crt-text-lg);
      cursor: pointer;
    }
  `,
})
export class CrtToaster {
  protected readonly service = inject(ToastService);
}
