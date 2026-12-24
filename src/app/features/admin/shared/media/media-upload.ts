import { Component, DestroyRef, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription } from 'rxjs';
import { AdminUploadApi, MediaAsset, MediaPurpose } from '@api/admin/admin-media.api';
import { CrtButton } from '@shared/ui/button';
import { adminMessage } from '../errors';
import { fileProblem, fileSize, sizeProblem } from './media-rules';

/** One file at a time: preview, local checks, real progress and manual retry. */
@Component({
  selector: 'app-admin-media-upload',
  imports: [CrtButton],
  template: `
    <label>
      Archivo (JPG, PNG o WebP, máximo 10 MB)
      <input
        #picker
        type="file"
        accept="image/jpeg,image/png,image/webp"
        [disabled]="progress() !== null"
        (change)="choose(picker.files?.[0]); picker.value = ''"
      />
    </label>
    @if (file(); as selected) {
      <div class="selected">
        <img [src]="preview()" alt="Vista previa del archivo elegido" />
        <span>{{ selected.name }} · {{ size(selected.size) }}</span>
        @if (progress() === null) {
          <button appCrtButton type="button" (click)="upload()">Subir</button>
          <button appCrtButton variant="secondary" type="button" (click)="clear()">Quitar</button>
        } @else {
          <progress max="100" [value]="progress()" aria-label="Progreso de la carga"></progress>
          <span>{{ progress() }} %</span>
        }
      </div>
    }
    <p class="error" role="alert">{{ error() }}</p>
  `,
  styles: `
    label {
      display: grid;
      gap: var(--crt-space-1);
      font-weight: 600;
    }
    .selected {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: var(--crt-space-3);
      margin-top: var(--crt-space-3);
    }
    img {
      width: 6rem;
      height: 6rem;
      object-fit: contain;
    }
    .error {
      color: var(--crt-danger-text);
    }
  `,
})
export class AdminMediaUpload {
  readonly purpose = input.required<MediaPurpose>();
  readonly uploaded = output<MediaAsset>();

  private readonly api = inject(AdminUploadApi);
  private readonly destroyRef = inject(DestroyRef);
  private request: Subscription | null = null;

  protected readonly file = signal<File | null>(null);
  protected readonly preview = signal('');
  protected readonly progress = signal<number | null>(null);
  protected readonly error = signal('');
  protected readonly size = fileSize;

  constructor() {
    this.destroyRef.onDestroy(() => this.clear());
  }

  protected async choose(file: File | undefined): Promise<void> {
    this.clear();
    if (!file) return;
    let problem = fileProblem(file);
    if (!problem) {
      try {
        const bitmap = await createImageBitmap(file);
        problem = sizeProblem(bitmap.width, bitmap.height);
        bitmap.close();
      } catch {
        problem = 'El archivo no es una imagen válida.';
      }
    }
    if (problem) return this.error.set(problem);
    this.file.set(file);
    this.preview.set(URL.createObjectURL(file));
  }

  protected upload(): void {
    const file = this.file();
    if (!file || this.progress() !== null) return;
    this.error.set('');
    this.progress.set(0);
    this.request = this.api
      .upload(file, this.purpose())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ progress, asset }) => {
          this.progress.set(progress);
          if (!asset) return;
          this.clear();
          this.uploaded.emit(asset);
        },
        error: (error: unknown) => {
          this.progress.set(null);
          this.error.set(adminMessage(error));
        },
      });
  }

  protected clear(): void {
    this.request?.unsubscribe();
    this.request = null;
    if (this.preview()) URL.revokeObjectURL(this.preview());
    this.preview.set('');
    this.file.set(null);
    this.progress.set(null);
    this.error.set('');
  }
}
