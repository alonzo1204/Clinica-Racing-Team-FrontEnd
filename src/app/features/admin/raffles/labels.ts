import { RaffleState } from '@api/admin/admin-raffles.api';

export const STATE_LABELS: Record<RaffleState, string> = {
  DRAFT: 'Borrador',
  SCHEDULED: 'Programado',
  OPEN: 'En venta',
  PAUSED: 'En pausa',
  SALES_CLOSED: 'Ventas cerradas',
  RECONCILING: 'Conciliando',
  READY_TO_DRAW: 'Listo para sortear',
  COMPLETED: 'Finalizado',
  CANCELLED: 'Cancelado',
};

export const stateLabel = (value: unknown): string =>
  STATE_LABELS[value as RaffleState] ?? String(value ?? '');
