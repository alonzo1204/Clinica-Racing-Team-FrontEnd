import { Product } from '@api/catalog.models';

/**
 * schema.org Product and breadcrumbs, only from published values. There is no `Offer` without a
 * published price, and ratings or reviews do not exist.
 */
export function productStructuredData(
  product: Product,
  siteOrigin: string | null,
  path: string,
): Record<string, unknown> {
  const absolute = (value: string) => (siteOrigin ? siteOrigin + value : undefined);
  const trail = [
    { name: 'Inicio', path: '/' },
    { name: 'Productos', path: '/productos' },
    { name: product.name, path },
  ];
  const data = {
    '@type': 'Product',
    name: product.name,
    sku: product.sku,
    description: product.summary || product.description || undefined,
    category: product.category ?? undefined,
    ...(product.brand && { brand: { '@type': 'Brand', name: product.brand } }),
    image: siteOrigin ? product.images.map((image) => siteOrigin + image.url) : undefined,
    ...(product.offer && {
      offers: {
        '@type': 'Offer',
        price: product.offer.amount,
        priceCurrency: product.offer.currency,
        availability: `https://schema.org/${product.available ? 'InStock' : 'OutOfStock'}`,
        url: absolute(path),
      },
    }),
  };
  return {
    '@context': 'https://schema.org',
    '@graph': [
      data,
      {
        '@type': 'BreadcrumbList',
        itemListElement: trail.map((step, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: step.name,
          item: absolute(step.path),
        })),
      },
    ],
  };
}
