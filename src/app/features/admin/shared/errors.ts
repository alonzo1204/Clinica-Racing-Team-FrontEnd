import { ApiError, toApiError, userMessage } from '@core/http/api-error';

/** What an administrator can do about a failed operation. Backend text is never shown. */
export function adminMessage(error: unknown): string {
  const { kind, status }: ApiError = toApiError(error);
  if (status === 413) return 'El archivo supera el tamaño o las dimensiones permitidas.';
  if (status === 415) return 'El tipo de archivo no está permitido.';
  if (kind === 'conflict') {
    return (
      'El servidor rechazó la operación por un conflicto: otra persona cambió el registro, ' +
      'el identificador ya existe, está en uso o su estado no lo permite. Recarga y revisa.'
    );
  }
  if (kind === 'validation') {
    return 'El servidor rechazó los datos. Revisa los campos y las reglas de publicación.';
  }
  if (kind === 'authorization') return 'Tu cuenta no tiene permiso para esta operación.';
  if (kind === 'rate-limit') {
    return 'Demasiadas solicitudes. Espera unos minutos antes de volver a intentarlo.';
  }
  if (kind === 'timeout' || kind === 'network') {
    return 'No se pudo confirmar la operación. Comprueba la lista antes de repetirla.';
  }
  return userMessage(error);
}
