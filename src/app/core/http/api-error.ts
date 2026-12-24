import { HttpErrorResponse } from '@angular/common/http';
import { TimeoutError } from 'rxjs';

export type ApiErrorKind =
  | 'network'
  | 'timeout'
  | 'validation'
  | 'authentication'
  | 'authorization'
  | 'not-found'
  | 'conflict'
  | 'rate-limit'
  | 'server'
  | 'unknown';

/** Safe to hand to the UI: it never carries the backend message, body or headers. */
export class ApiError extends Error {
  constructor(
    readonly kind: ApiErrorKind,
    readonly status = 0,
    readonly code?: string,
    readonly requestId?: string,
  ) {
    super(`API ${kind} error`);
    this.name = 'ApiError';
  }
}

const BY_STATUS: Record<number, ApiErrorKind> = {
  0: 'network',
  400: 'validation',
  401: 'authentication',
  403: 'authorization',
  404: 'not-found',
  409: 'conflict',
  413: 'validation',
  415: 'validation',
  422: 'validation',
  429: 'rate-limit',
};

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (error instanceof TimeoutError) return new ApiError('timeout');
  if (!(error instanceof HttpErrorResponse)) return new ApiError('unknown');

  const kind = BY_STATUS[error.status] ?? (error.status >= 500 ? 'server' : 'unknown');
  // Backend envelope: { success: false, error: { code, message }, requestId }.
  const body = error.error as { error?: { code?: unknown }; requestId?: unknown } | null;
  const code = typeof body?.error?.code === 'string' ? body.error.code : undefined;
  const requestId = typeof body?.requestId === 'string' ? body.requestId : undefined;
  return new ApiError(kind, error.status, code, requestId);
}

export const isAuthenticationError = (error: unknown) =>
  toApiError(error).kind === 'authentication';

const MESSAGES: Record<ApiErrorKind, string> = {
  network: 'No hay conexión con el servidor. Revisa tu red e inténtalo de nuevo.',
  timeout: 'El servidor tardó demasiado en responder. Inténtalo de nuevo.',
  validation: 'Revisa los datos ingresados.',
  authentication: 'Tu sesión no es válida. Ingresa nuevamente.',
  authorization: 'No tienes permiso para realizar esta acción.',
  'not-found': 'No encontramos lo que buscabas.',
  conflict: 'La información cambió. Actualiza e inténtalo de nuevo.',
  'rate-limit': 'Demasiados intentos. Espera unos minutos antes de volver a probar.',
  server: 'El servicio no está disponible por el momento.',
  unknown: 'Ocurrió un error inesperado.',
};

export const userMessage = (error: unknown) => MESSAGES[toApiError(error).kind];
