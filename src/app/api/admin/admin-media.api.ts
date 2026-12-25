import { HttpClient, HttpContext, HttpEventType, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { filter, map, Observable } from 'rxjs';
import { API_BASE_URL } from '@core/config/api-base-url';
import { authMode, TIMEOUT_MS } from '@core/http/api-context';
import { ApiError } from '@core/http/api-error';
import { BROWSER_ORIGIN as O, CSRF_VALUE as C } from '../api-response';
import { DefaultService } from '../generated/admin-content/api/default.service';
import { options } from './admin-request';

/** Purposes an administrator manages here; raffle and payment files belong to later stages. */
export const MEDIA_PURPOSES = [
  'branding',
  'banner',
  'service',
  'gallery',
  'product',
  'motorcycle',
  'raffle',
  'prize',
] as const;
export type MediaPurpose = (typeof MEDIA_PURPOSES)[number];

export interface MediaAsset {
  id: string;
  original_name: string;
  mime: string;
  bytes: number;
  width: number;
  height: number;
  visibility: 'public' | 'private';
  purpose: string;
  status: string;
  variants: Record<string, unknown>;
  created_at: string;
}

export interface UploadState {
  /** 0 to 100 of bytes sent. */
  progress: number;
  asset: MediaAsset | null;
}

const toAsset = (value: unknown): MediaAsset => {
  const asset = value as MediaAsset | null;
  if (!asset || typeof asset.id !== 'string') throw new ApiError('server');
  return asset;
};

@Injectable({ providedIn: 'root' })
export class AdminMediaApi {
  private readonly api = inject(DefaultService);
  private readonly base = inject(API_BASE_URL);

  list(page: number, pageSize: number): Observable<MediaAsset[]> {
    return this.api
      .adminMediaGet(page, pageSize, 'body', false, options())
      .pipe(map((response) => ((response.data?.items ?? []) as unknown[]).map(toAsset)));
  }

  /** Public files are served by their id; no private storage path is ever exposed. */
  thumbnail(id: string): string {
    return `${this.base}/public/media/${id}/thumbnail`;
  }

  /** Only unreferenced files can be archived; the server answers 409 otherwise. */
  archive(id: string): Observable<void> {
    return this.api
      .adminMediaIdDelete(O, C, id, 'body', false, options())
      .pipe(map(() => undefined));
  }
}

/**
 * Uploads are sent by hand: the generated method always labels the body as `image/webp` and the
 * server checks the declared type against the file. Provided by the admin routes together with
 * an XHR client, because the fetch backend cannot report upload progress.
 */
@Injectable()
export class AdminUploadApi {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  upload(file: File, purpose: MediaPurpose): Observable<UploadState> {
    // Header values must be ASCII; the server sanitises the name again.
    const name = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-100);
    return this.http
      .post<{ data?: unknown }>(`${this.base}/admin/media`, file, {
        params: new HttpParams().set('purpose', purpose),
        headers: { 'Content-Type': file.type, 'X-File-Name': name },
        context: (authMode('auto') as HttpContext).set(TIMEOUT_MS, 120_000),
        observe: 'events',
        reportProgress: true,
        transferCache: false,
      })
      .pipe(
        filter(
          (event) =>
            event.type === HttpEventType.UploadProgress || event.type === HttpEventType.Response,
        ),
        map((event): UploadState => {
          if (event.type === HttpEventType.Response) {
            return { progress: 100, asset: toAsset(event.body?.data) };
          }
          const progress = event.type === HttpEventType.UploadProgress ? event : null;
          const total = progress?.total ?? file.size;
          return { progress: Math.round((100 * (progress?.loaded ?? 0)) / total), asset: null };
        }),
      );
  }
}
