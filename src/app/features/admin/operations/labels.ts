/** Interaction types of the public analytics endpoint; an unknown one is shown as received. */
export const INTERACTION: Record<string, string> = {
  PRODUCT_VIEW: 'Vistas de productos',
  MOTORCYCLE_VIEW: 'Vistas de motocicletas',
  SERVICE_VIEW: 'Vistas de servicios',
  SEARCH: 'Búsquedas',
  WHATSAPP_CLICK: 'Clics en WhatsApp',
  BANNER_CLICK: 'Clics en banners',
};

export const JOB: Record<string, string> = {
  PENDING: 'Pendiente',
  RUNNING: 'En ejecución',
  RETRY: 'Esperando reintento',
  COMPLETED: 'Completado',
  FAILED: 'Fallido',
  CANCELLED: 'Cancelado',
  UNCERTAIN: 'Resultado incierto',
  TIMEOUT: 'Tiempo agotado',
  ABANDONED: 'Abandonado',
};

export const DELIVERY: Record<string, string> = {
  PENDING: 'Solicitud aceptada, sin enviar',
  SENDING: 'Enviándose',
  SENT: 'Enviado al proveedor (entrega no confirmada)',
  TEMPORARY: 'Fallo temporal',
  PERMANENT: 'Fallo definitivo',
  DISABLED: 'Canal desactivado',
  UNCERTAIN: 'Sin confirmar',
  EXPIRED: 'Vencido',
};

/** Only what the server reports from recorded outcomes. */
export const HEALTH: Record<string, string> = {
  HEALTHY: 'Operativo',
  DEGRADED: 'Degradado',
  UNAVAILABLE: 'No disponible',
  NOT_CONFIGURED: 'No configurado',
  DISABLED: 'Desactivado',
  UNKNOWN: 'Desconocido',
};
