import { BusinessInfo } from '@api/content.models';
import { MotorcycleSummary } from '@api/motorcycle.models';
import { whatsappUrl } from '@shared/util/links';

export const CONDITION_LABEL = { NEW: 'Nueva', USED: 'Usada' } as const;

/**
 * WhatsApp message about one published unit, to the number the business published. Nothing about
 * the visitor goes into it, and the visitor still has to press send.
 */
export function motorcycleEnquiry(
  info: BusinessInfo | null | undefined,
  siteOrigin: string | null,
  item: MotorcycleSummary,
): string | null {
  return whatsappUrl(
    info?.whatsapp,
    info?.whatsappMessage,
    `Motocicleta: ${item.title}`,
    item.brand && `Marca: ${item.brand}`,
    item.model && `Modelo: ${item.model}`,
    item.variant && `Variante: ${item.variant}`,
    item.year === null ? null : `Año: ${item.year}`,
    item.condition && `Condición: ${CONDITION_LABEL[item.condition]}`,
    item.code && `Código: ${item.code}`,
    siteOrigin && `${siteOrigin}/motocicletas/${encodeURIComponent(item.slug)}`,
    item.availability === 'AVAILABLE'
      ? '¿Está disponible?'
      : 'Figura no disponible: ¿tienen una similar?',
  );
}
