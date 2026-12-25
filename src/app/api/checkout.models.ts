import { ApiError } from '@core/http/api-error';
import { dateTime, money } from '@shared/util/format';

export const PURCHASE_STATUSES = [
  'PENDING_PAYMENT',
  'UNDER_REVIEW',
  'PAYMENT_REJECTED',
  'EXPIRED',
  'CANCELLED',
  'CONFIRMED',
] as const;
export type PurchaseStatus = (typeof PURCHASE_STATUSES)[number];

export interface PaymentMethod {
  readonly id: string;
  readonly name: string;
  readonly type: string;
  readonly holder: string;
  readonly destination: string;
  readonly instructions: string;
  readonly qrUrl: string | null;
}

export interface PurchasePolicy {
  readonly minUnits: number;
  readonly maxUnits: number;
  readonly requirePhone: boolean;
  readonly requireDocument: boolean;
}

export interface PaymentOptions {
  readonly methods: readonly PaymentMethod[];
  /** `null` while the organiser has not enabled online purchases. */
  readonly policy: PurchasePolicy | null;
}

export interface Purchase {
  readonly id: string;
  /** Public reference the buyer keeps. */
  readonly code: string;
  readonly status: PurchaseStatus;
  readonly version: number;
  readonly units: number;
  /** Exact decimal from the server: it is what must be paid. */
  readonly total: string;
  readonly totalLabel: string;
  readonly expiresAt: string;
  readonly attempts: number;
  readonly rejection: string | null;
}

export interface Participation {
  readonly status: PurchaseStatus;
  readonly raffle: string;
  readonly units: number;
  readonly confirmedOn: string | null;
  readonly tickets: readonly string[];
}

export interface AccessGrant {
  purchaseId: string;
  token: string;
}

export interface ReceiptData {
  methodId: string;
  amount: string;
  reference: string;
  operationAt: string;
  version: number;
}

const METHOD_TYPES: Record<string, string> = {
  YAPE: 'Yape',
  PLIN: 'Plin',
  BANK_TRANSFER: 'Transferencia bancaria',
  OTHER_MANUAL: 'Otro medio',
};

const OTHER_REASON = 'Comunícate con el organizador para conocer el motivo.';

const REJECTIONS: Record<string, string> = {
  UNREADABLE: 'La imagen no se puede leer.',
  INVALID_REFERENCE: 'El número de operación no es válido.',
  WRONG_DESTINATION: 'El pago fue a otro destino.',
  AMOUNT_MISMATCH: 'El monto no coincide.',
};

type Dto = Record<string, unknown>;
const object = (value: unknown): Dto => (value && typeof value === 'object' ? (value as Dto) : {});
const list = (value: unknown): Dto[] => (Array.isArray(value) ? value.map(object) : []);
const text = (value: unknown) => (typeof value === 'string' ? value : '');
const whole = (value: unknown) => (Number.isInteger(value) ? (value as number) : 0);
const isStatus = (value: unknown): value is PurchaseStatus =>
  PURCHASE_STATUSES.includes(value as PurchaseStatus);

export function toOptions(base: string, value: unknown): PaymentOptions {
  const dto = object(value);
  const policy = dto['policy'] ? object(dto['policy']) : null;
  const min = whole(policy?.['minUnits']);
  const max = whole(policy?.['maxUnits']);
  return {
    methods: list(dto['items']).flatMap((item) => {
      const id = text(item['id']);
      const destination = text(item['destination']);
      if (!id || !destination) return [];
      const qr = text(item['qrId']);
      return [
        {
          id,
          name: text(item['name']),
          type: METHOD_TYPES[text(item['type'])] ?? 'Otro medio',
          holder: text(item['holder']),
          destination,
          instructions: text(item['instructions']),
          qrUrl: /^[0-9a-f-]{36}$/i.test(qr) ? `${base}/public/media/${qr}/medium` : null,
        },
      ];
    }),
    policy:
      policy && min > 0 && max >= min
        ? {
            minUnits: min,
            maxUnits: max,
            requirePhone: policy['requirePhone'] === true,
            requireDocument: policy['requireDocument'] === true,
          }
        : null,
  };
}

/** An unreadable answer is an error: a purchase is never assumed. */
export function toPurchase(value: unknown): Purchase {
  const dto = object(value);
  const status = dto['status'];
  const total = text(dto['total']);
  const totalLabel = money(total, dto['currency']);
  if (!text(dto['id']) || !isStatus(status) || !totalLabel) throw new ApiError('server');
  const attempts = list(dto['attempts']);
  const rejected = status === 'PAYMENT_REJECTED' ? text(attempts[0]?.['reason']) : '';
  return {
    id: text(dto['id']),
    code: text(dto['code']),
    status,
    version: whole(dto['version']),
    units: whole(dto['units']),
    total,
    totalLabel,
    expiresAt: text(dto['expiresAt']),
    attempts: attempts.length,
    rejection: rejected ? (REJECTIONS[rejected] ?? OTHER_REASON) : null,
  };
}

export function toParticipation(value: unknown): Participation {
  const dto = object(value);
  const status = dto['status'];
  if (!isStatus(status)) throw new ApiError('server');
  return {
    status,
    raffle: text(dto['event']),
    units: whole(dto['units']),
    confirmedOn: dateTime(dto['confirmedAt']),
    // Numbers exist only when the backend issued them.
    tickets: list(dto['tickets']).flatMap((ticket) => text(ticket['code']) || []),
  };
}

export const PURCHASE_LABELS: Record<PurchaseStatus, string> = {
  PENDING_PAYMENT: 'Pago pendiente',
  UNDER_REVIEW: 'Comprobante recibido, pago en revisión',
  PAYMENT_REJECTED: 'Pago rechazado',
  EXPIRED: 'Reserva vencida',
  CANCELLED: 'Compra cancelada',
  CONFIRMED: 'Pago confirmado',
};
