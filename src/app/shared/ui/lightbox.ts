import { Component, effect, ElementRef, input, model, signal, viewChild } from '@angular/core';
import { ContentImage } from '@api/content.models';
import { CrtButton } from './button';

/**
 * Image grid with a native modal viewer: focus containment, Escape and focus return come from
 * <dialog>; arrows move between images and the image can be enlarged.
 */
@Component({
  selector: 'app-crt-lightbox',
  imports: [CrtButton],
  template: `
    <ul class="grid">
      @for (image of showGrid() ? images() : []; track $index) {
        <li>
          <button
            type="button"
            class="thumb"
            (click)="$any($event.currentTarget).focus(); show($index)"
          >
            <img
              [src]="image.url"
              [srcset]="image.srcset"
              sizes="(min-width: 48rem) 18rem, 50vw"
              [alt]="image.alt || 'Imagen ' + ($index + 1)"
              loading="lazy"
              decoding="async"
              (error)="$any($event.target).classList.add('is-broken')"
            />
          </button>
        </li>
      }
    </ul>

    <dialog
      #dialog
      tabindex="-1"
      aria-label="Visor de imágenes"
      (close)="index.set(null)"
      (keydown.arrowLeft)="move(-1)"
      (keydown.arrowRight)="move(1)"
    >
      @if (current(); as image) {
        <div class="stage" [class.zoomed]="zoomed()">
          <img [src]="image.url" [alt]="image.alt" />
        </div>
        <p aria-live="polite">{{ image.alt }} ({{ index()! + 1 }} de {{ images().length }})</p>
        <div class="bar">
          <button appCrtButton variant="secondary" type="button" (click)="move(-1)">
            Anterior
          </button>
          <button
            appCrtButton
            variant="secondary"
            type="button"
            [attr.aria-pressed]="zoomed()"
            (click)="zoomed.set(!zoomed())"
          >
            Ampliar
          </button>
          <button appCrtButton variant="secondary" type="button" (click)="move(1)">
            Siguiente
          </button>
          <button appCrtButton type="button" (click)="index.set(null)">Cerrar</button>
        </div>
      }
    </dialog>
  `,
  styleUrl: './lightbox.scss',
})
export class CrtLightbox {
  readonly images = input.required<readonly ContentImage[]>();
  readonly index = model<number | null>(null);
  /** `false` when the page draws its own thumbnails and only needs the viewer. */
  readonly showGrid = input(true);

  protected readonly zoomed = signal(false);
  protected readonly current = () => {
    const at = this.index();
    return at === null ? null : (this.images()[at] ?? null);
  };
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const element = this.dialog().nativeElement;
      if (typeof element.showModal !== 'function') return;
      const open = this.index() !== null;
      if (open && !element.open) element.showModal();
      else if (!open && element.open) element.close();
    });
  }

  protected show(at: number): void {
    this.zoomed.set(false);
    this.index.set(at);
  }

  protected move(step: number): void {
    const at = this.index();
    if (at === null) return;
    this.zoomed.set(false);
    this.index.set((at + step + this.images().length) % this.images().length);
  }
}
