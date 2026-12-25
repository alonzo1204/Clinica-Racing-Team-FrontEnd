import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import {
  AdminMediaApi,
  MEDIA_PURPOSES,
  MediaAsset,
  MediaPurpose,
} from '@api/admin/admin-media.api';
import { Confirm } from '@layouts/admin-layout/confirm';
import { CrtButton } from '@shared/ui/button';
import { CrtEmptyState } from '@shared/ui/empty-state';
import { CrtErrorState } from '@shared/ui/error-state';
import { firstValueFrom } from 'rxjs';
import { Can } from '../shared/can';
import { adminMessage } from '../shared/errors';
import { fileSize } from '../shared/media/media-rules';
import { AdminMediaUpload } from '../shared/media/media-upload';
import { AdminPageHeader } from '../shared/page-header';
import { CrtPagination } from '@shared/ui/pagination';

const PAGE_SIZE = 20;

export const PURPOSE_LABELS: Record<string, string> = {
  branding: 'Marca',
  banner: 'Banner',
  service: 'Servicio',
  gallery: 'Galería',
  product: 'Producto',
  motorcycle: 'Motocicleta',
  raffle: 'Sorteo',
  prize: 'Premio',
};

/** The list endpoint only paginates: it offers no search or filters. */
@Component({
  selector: 'app-admin-media-library',
  imports: [
    Can,
    CrtButton,
    CrtEmptyState,
    CrtErrorState,
    AdminMediaUpload,
    AdminPageHeader,
    CrtPagination,
  ],
  template: `
    <app-admin-page-header heading="Biblioteca multimedia" />

    <section *appCan="'media.manage'" class="upload" aria-label="Subir imagen">
      <label>
        Destino de la imagen
        <select #purpose (change)="target.set($any(purpose.value))">
          @for (value of purposes; track value) {
            <option [value]="value" [selected]="value === target()">{{ labels[value] }}</option>
          }
        </select>
      </label>
      <app-admin-media-upload [purpose]="target()" (uploaded)="uploaded($event)" />
    </section>

    <p role="status">{{ notice() }}</p>
    <p class="error" role="alert">{{ error() }}</p>

    @if (assets.error()) {
      <app-crt-error-state heading="No se pudo cargar la biblioteca">
        <p>{{ message(assets.error()) }}</p>
        <button appCrtButton type="button" (click)="assets.reload()">Reintentar</button>
      </app-crt-error-state>
    } @else if (assets.isLoading()) {
      <p role="status">Cargando…</p>
    } @else {
      @if (items().length) {
        <ul>
          @for (asset of items(); track asset.id) {
            <li>
              @if (asset.status === 'available' && asset.visibility === 'public') {
                <img [src]="api.thumbnail(asset.id)" [alt]="asset.original_name" loading="lazy" />
              } @else {
                <span class="missing">Sin vista previa</span>
              }
              <strong>{{ asset.original_name }}</strong>
              <span
                >{{ labels[asset.purpose] ?? asset.purpose }} ·
                {{ statuses[asset.status] ?? asset.status }}</span
              >
              <span>{{ asset.width }}×{{ asset.height }} · {{ size(asset.bytes) }}</span>
              <span>{{ asset.mime }} · variantes: {{ variants(asset) }}</span>
              <button
                *appCan="'media.manage'"
                appCrtButton
                variant="ghost"
                type="button"
                [disabled]="busy() || asset.status !== 'available'"
                (click)="archive(asset)"
              >
                Archivar
              </button>
            </li>
          }
        </ul>
      } @else {
        <app-crt-empty-state heading="No hay imágenes en esta página" />
      }
      <app-crt-pagination [page]="page()" [hasNext]="full()" (go)="page.set($event)" />
    }
  `,
  styles: `
    .upload {
      display: grid;
      gap: var(--crt-space-3);
      max-width: 32rem;
    }
    label {
      display: grid;
      gap: var(--crt-space-1);
      font-weight: 600;
    }
    ul {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr));
      gap: var(--crt-space-4);
      padding: 0;
      list-style: none;
    }
    li {
      display: grid;
      gap: var(--crt-space-1);
      align-content: start;
      padding: var(--crt-space-3);
      border: var(--crt-border-width) solid var(--crt-border);
      border-radius: var(--crt-radius-md);
      background: var(--crt-surface-raised);
      overflow-wrap: anywhere;
      font-size: var(--crt-text-sm);
    }
    img,
    .missing {
      display: grid;
      place-items: center;
      width: 100%;
      aspect-ratio: 4 / 3;
      object-fit: contain;
    }
    .error {
      color: var(--crt-danger-text);
    }
  `,
})
export class MediaLibrary {
  protected readonly api = inject(AdminMediaApi);
  private readonly confirm = inject(Confirm);

  protected readonly purposes = MEDIA_PURPOSES;
  protected readonly labels = PURPOSE_LABELS;
  protected readonly statuses: Record<string, string> = {
    pending: 'Pendiente',
    available: 'Disponible',
    failed: 'Fallida',
    archived: 'Archivada',
  };
  protected readonly size = fileSize;
  protected readonly message = adminMessage;
  protected readonly target = signal<MediaPurpose>('product');
  protected readonly page = signal(1);
  protected readonly busy = signal(false);
  protected readonly notice = signal('');
  protected readonly error = signal('');

  protected readonly assets = rxResource({
    params: () => this.page(),
    stream: ({ params }) => this.api.list(params, PAGE_SIZE),
  });
  protected readonly items = computed(() => (this.assets.hasValue() ? this.assets.value() : []));
  protected readonly full = computed(() => this.items().length === PAGE_SIZE);

  protected variants(asset: MediaAsset): string {
    return Object.keys(asset.variants ?? {}).join(', ') || '—';
  }

  protected uploaded(asset: MediaAsset): void {
    this.notice.set(`Imagen «${asset.original_name}» subida.`);
    if (this.page() === 1) this.assets.reload();
    else this.page.set(1);
  }

  protected async archive(asset: MediaAsset): Promise<void> {
    const confirmed = await this.confirm.ask({
      title: 'Archivar imagen',
      message: `«${asset.original_name}» dejará de estar disponible. El panel no la restaura.`,
      action: 'Archivar',
    });
    if (!confirmed || this.busy()) return;
    this.busy.set(true);
    this.notice.set('');
    this.error.set('');
    try {
      await firstValueFrom(this.api.archive(asset.id));
      this.notice.set('Imagen archivada.');
      this.assets.reload();
    } catch (error) {
      this.error.set(adminMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
