import { Classification } from '@api/admin/admin-finance.api';

export const CLASSIFICATION: Record<Classification, string> = {
  MATCHED: 'Coincide',
  UNMATCHED: 'Sin coincidencia',
  DUPLICATE: 'Referencia duplicada',
  AMBIGUOUS: 'Ambiguo',
  AMOUNT_MISMATCH: 'El importe no coincide',
  DESTINATION_MISMATCH: 'El destino no coincide',
  LATE_PAYMENT: 'Pago fuera de plazo',
  CAPACITY_CONFLICT: 'Sin cupo disponible',
};

export const OUTCOMES: Record<string, string> = {
  VERIFIED_MATCH: 'Coincidencia verificada',
  REVIEW_REQUIRED: 'Revisión manual',
  NO_MATCH: 'Sin coincidencia',
  AMBIGUOUS: 'Ambiguo',
  DUPLICATE: 'Duplicado',
  INVALID: 'No válido',
  PROVIDER_UNAVAILABLE: 'Proveedor no disponible',
  UNCERTAIN: 'Incierto',
};

export const EXTRACTION: Record<string, string> = {
  COMPLETED: 'Leído',
  UNREADABLE: 'Ilegible',
  INCOMPLETE: 'Incompleto',
  CONFLICTING: 'Datos en conflicto',
  INVALID: 'No válido',
  UNSUPPORTED: 'Formato no admitido',
  FAILED: 'Falló la lectura',
};

export const MOVEMENT: Record<string, string> = {
  UNMATCHED: 'Sin asociar',
  REVIEW: 'En revisión',
  CONSUMED: 'Aplicado a una compra',
  VOIDED: 'Anulado',
};

export const CHANNELS = [
  ['YAPE', 'Yape'],
  ['PLIN', 'Plin'],
  ['BANK_TRANSFER', 'Transferencia bancaria'],
  ['OTHER_MANUAL', 'Otro medio'],
] as const;

export const ATTEMPT: Record<string, string> = {
  SUBMITTED: 'Enviado',
  UNDER_REVIEW: 'En revisión',
  REJECTED: 'Rechazado',
  APPROVED: 'Aprobado',
};
