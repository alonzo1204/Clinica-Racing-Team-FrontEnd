import { afterNextRender, Component, ElementRef, inject, input, linkedSignal } from '@angular/core';
import { ContentImage } from '@api/content.models';

/**
 * Responsive CMS image in a fixed ratio box (no layout shift). A missing or broken image leaves
 * a CRT placeholder. `priority` is for the single largest image of a page.
 */
@Component({
  selector: 'app-crt-media',
  host: { '[style.aspect-ratio]': 'ratio()', '[class.contain]': "fit() === 'contain'" },
  template: `
    @if (image(); as picture) {
      @if (!failed()) {
        <picture>
          @if (mobile(); as small) {
            <source media="(max-width: 47.99rem)" [srcset]="small.srcset" [sizes]="sizes()" />
          }
          <img
            [src]="picture.url"
            [srcset]="picture.srcset"
            [sizes]="sizes()"
            [alt]="picture.alt"
            [attr.loading]="priority() ? 'eager' : 'lazy'"
            [attr.fetchpriority]="priority() ? 'high' : null"
            decoding="async"
            (error)="failed.set(true)"
          />
        </picture>
      }
    }
    @if (failed()) {
      <span class="placeholder" role="img" [attr.aria-label]="image()?.alt || 'Sin imagen'"></span>
    }
  `,
  styles: `
    :host {
      display: block;
      position: relative;
      overflow: hidden;
      background: var(--crt-graphite);
    }
    img,
    .placeholder {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    :host(.contain) img {
      object-fit: contain;
    }
    .placeholder {
      background:
        linear-gradient(115deg, transparent 58%, var(--crt-racing-red) 58% 62%, transparent 62%),
        linear-gradient(
          115deg,
          transparent 65%,
          var(--crt-performance-green) 65% 67%,
          transparent 67%
        ),
        var(--crt-carbon-black);
    }
  `,
})
export class CrtMedia {
  readonly image = input<ContentImage | null>(null);
  readonly mobile = input<ContentImage | null>(null);
  readonly sizes = input('(min-width: 64rem) 24rem, (min-width: 48rem) 50vw, 100vw');
  readonly ratio = input('4 / 3');
  readonly priority = input(false);
  /** Product photos must not be cropped. */
  readonly fit = input<'cover' | 'contain'>('cover');

  protected readonly failed = linkedSignal(() => this.image() === null);

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    // A server rendered image can fail before hydration, when no listener exists yet.
    afterNextRender(() => {
      const img = host.querySelector('img');
      if (img?.complete && !img.naturalWidth) this.failed.set(true);
    });
  }
}
