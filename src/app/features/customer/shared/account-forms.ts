import { AbstractControl, ValidatorFn, Validators } from '@angular/forms';
import { toApiError, userMessage } from '@core/http/api-error';

/** Six digits, or the 43 character code that the "email link" channel sends. */
export const PROOF = /^([0-9]{6}|[\w-]{43})$/;
export const PHONE = /^\+[1-9]\d{6,14}$/;
export const NAME = /^[\p{L}\p{M} .'-]+$/u;

export const PASSWORD = [Validators.required, Validators.minLength(12), Validators.maxLength(128)];
export const EMAIL = [Validators.required, Validators.email, Validators.maxLength(254)];

/** Codes pasted from an email often carry spaces or line breaks. */
export const cleanProof = (value: string) => value.replace(/\s+/g, '');

export const proofValidator: ValidatorFn = ({ value }: AbstractControl) =>
  PROOF.test(cleanProof(String(value ?? ''))) ? null : { proof: true };

export const matching =
  (first: string, second: string): ValidatorFn =>
  (group) =>
    group.get(first)?.value === group.get(second)?.value ? null : { mismatch: true };

/** A rejected code or password answers 401; the server does not say which part was wrong. */
export function accountMessage(error: unknown, rejected: string): string {
  const { kind } = toApiError(error);
  if (kind === 'authentication') return rejected;
  if (kind === 'rate-limit') {
    return 'Demasiados intentos. Espera unos minutos antes de volver a probar.';
  }
  if (kind === 'validation') return 'Revisa los datos ingresados.';
  return userMessage(error);
}
