import { Component, computed, input, linkedSignal, signal } from '@angular/core';
import { ContentImage } from '@api/content.models';
import { CrtLightbox } from '@shared/ui/lightbox';
import { CrtMedia } from '@shared/ui/media';

/** Main photograph, thumbnails and viewer of one product or motorcycle. Nothing is cropped. */
@Component({
  selector: 'app-media-gallery',
  imports: [CrtLightbox, CrtMedia],
  template: `
    <button
      type="button"
      class="main"
      [disabled]="!images().length"
      (click)="$any($event.currentTarget).focus(); viewing.set(selected())"
    >
      <app-crt-media
        fit="contain"
        sizes="(min-width: 64rem) 42rem, 100vw"
        [ratio]="ratio()"
        [image]="picture()"
        [priority]="true"
      />
      <span class="crt-sr-only">Ampliar imagen de {{ name() }}</span>
    </button>
    @if (images().length > 1) {
      <ul class="thumbs" [attr.aria-label]="label()">
        @for (image of images(); track image.id; let index = $index) {
          <li>
            <button
              type="button"
              [attr.aria-pressed]="index === selected()"
              [attr.aria-label]="'Ver imagen ' + (index + 1) + ': ' + image.alt"
              (click)="selected.set(index)"
            >
              <app-crt-media ratio="1" fit="contain" sizes="5rem" [image]="image" />
            </button>
          </li>
        }
      </ul>
    }
    <app-crt-lightbox [images]="images()" [showGrid]="false" [(index)]="viewing" />
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }
    button {
      display: block;
      width: 100%;
      padding: 0;
      border: var(--crt-border-width) solid var(--crt-border);
      background: none;
      cursor: pointer;
    }
    .main:not(:disabled) {
      cursor: zoom-in;
    }
    .thumbs {
      display: flex;
      flex-wrap: wrap;
      gap: var(--crt-space-2);
      margin: var(--crt-space-2) 0 0;
      padding: 0;
      list-style: none;
    }
    li {
      width: 5rem;
    }
    button[aria-pressed='true'] {
      border-color: var(--crt-accent);
      outline: 1px solid var(--crt-accent);
    }
  `,
})
export class MediaGallery {
  readonly images = input.required<readonly ContentImage[]>();
  /** Subject of the photographs, for assistive technology. */
  readonly name = input.required<string>();
  readonly label = input.required<string>();
  readonly ratio = input('1');

  protected readonly selected = linkedSignal(() => (this.images(), 0));
  protected readonly viewing = signal<number | null>(null);
  protected readonly picture = computed(() => this.images()[this.selected()] ?? null);
}
