import { ProductSummary } from '@api/catalog.models';
import { BusinessInfo } from '@api/content.models';
import { whatsappUrl } from '@shared/util/links';

/**
 * WhatsApp message about one product, to the number the business published. The product address
 * is added only when a public domain is configured. Nothing about the visitor goes into it.
 */
export function productEnquiry(
  info: BusinessInfo | null | undefined,
  siteOrigin: string | null,
  product: Pick<ProductSummary, 'name' | 'brand' | 'sku' | 'slug' | 'available'>,
): string | null {
  return whatsappUrl(
    info?.whatsapp,
    info?.whatsappMessage,
    `Producto: ${product.name}`,
    product.brand && `Marca: ${product.brand}`,
    product.sku && `SKU: ${product.sku}`,
    siteOrigin && `${siteOrigin}/productos/${encodeURIComponent(product.slug)}`,
    product.available ? '¿Está disponible?' : 'Figura agotado: ¿cuándo habrá reposición?',
  );
}
