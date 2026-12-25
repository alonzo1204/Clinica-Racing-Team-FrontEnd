import { Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { AdminMediaApi, MediaAsset, MediaPurpose } from '@api/admin/admin-media.api';
import { AdminSession } from '@core/auth/admin-session';
import { CrtButton } from '@shared/ui/button';
import { adminMessage } from '../errors';
import { CrtPagination } from '@shared/ui/pagination';
import { AdminMediaUpload } from './media-upload';

const PAGE_SIZE = 20;

/** Modal choice of an existing public image of the accepted purposes, or a new upload. */
@Component({
  selector: 'app-admin-media-picker',
  imports: [CrtButton, CrtPagination, AdminMediaUpload],
  template: `
    <dialog #dialog aria-label="Elegir imagen" (close)="finish(null)">
      @if (purposes().length) {
        <h2>Elegir imagen</h2>
        @if (!session.has('media.read')) {
          <p>Necesitas el permiso media.read para ver la biblioteca.</p>
        } @else if (assets.error()) {
          <p role="alert">{{ message(assets.error()) }}</p>
          <button appCrtButton variant="secondary" type="button" (click)="assets.reload()">
            Reintentar
          </button>
        } @else if (assets.isLoading()) {
          <p role="status">Cargando imágenes…</p>
        } @else {
          <ul>
            @for (asset of usable(); track asset.id) {
              <li>
                <button type="button" (click)="finish(asset)">
                  <img [src]="api.thumbnail(asset.id)" alt="" loading="lazy" />
                  <span>{{ asset.original_name }}</span>
                </button>
              </li>
            } @empty {
              <li>No hay imágenes compatibles en esta página.</li>
            }
          </ul>
          <app-crt-pagination [page]="page()" [hasNext]="full()" (go)="page.set($event)" />
        }
        @if (session.has('media.manage')) {
          <app-admin-media-upload [purpose]="purposes()[0]" (uploaded)="finish($event)" />
        }
        <button appCrtButton variant="secondary" type="button" (click)="finish(null)">
          Cancelar
        </button>
      }
    </dialog>
  `,
  styles: `
    dialog {
      width: min(calc(100% - 2rem), 48rem);
      max-height: 90dvh;
      border: var(--crt-border-width) solid var(--crt-border);
      border-radius: var(--crt-radius-md);
      background: var(--crt-surface-raised);
      color: var(--crt-text);
    }
    dialog::backdrop {
      background: rgb(0 0 0 / 65%);
    }
    ul {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(8rem, 1fr));
      gap: var(--crt-space-2);
      padding: 0;
      list-style: none;
    }
    li button {
      display: grid;
      gap: var(--crt-space-1);
      width: 100%;
      padding: var(--crt-space-2);
      border: var(--crt-border-width) solid var(--crt-border);
      background: none;
      color: inherit;
      cursor: pointer;
      overflow-wrap: anywhere;
    }
    img {
      width: 100%;
      aspect-ratio: 1;
      object-fit: contain;
    }
  `,
})
export class AdminMediaPicker {
  protected readonly api = inject(AdminMediaApi);
  protected readonly session = inject(AdminSession);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private resolve: ((asset: MediaAsset | null) => void) | null = null;

  protected readonly purposes = signal<readonly MediaPurpose[]>([]);
  protected readonly page = signal(1);
  protected readonly message = adminMessage;

  protected readonly assets = rxResource({
    params: () =>
      this.purposes().length && this.session.has('media.read') ? this.page() : undefined,
    stream: ({ params }) => this.api.list(params, PAGE_SIZE),
  });
  private readonly items = computed(() => (this.assets.hasValue() ? this.assets.value() : []));
  protected readonly full = computed(() => this.items().length === PAGE_SIZE);
  protected readonly usable = computed(() =>
    this.items().filter(
      (asset) =>
        asset.status === 'available' &&
        asset.visibility === 'public' &&
        (this.purposes() as readonly string[]).includes(asset.purpose),
    ),
  );

  pick(purposes: readonly MediaPurpose[]): Promise<MediaAsset | null> {
    this.resolve?.(null);
    this.page.set(1);
    this.purposes.set(purposes);
    this.dialog().nativeElement.showModal?.();
    return new Promise((resolve) => (this.resolve = resolve));
  }

  protected finish(asset: MediaAsset | null): void {
    const resolve = this.resolve;
    this.resolve = null;
    this.purposes.set([]);
    this.dialog().nativeElement.close?.();
    resolve?.(asset);
  }
}
