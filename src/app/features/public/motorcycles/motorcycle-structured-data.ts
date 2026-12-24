import { Motorcycle } from '@api/motorcycle.models';

interface Step {
  readonly name: string;
  readonly path: string;
}

const itemList = (siteOrigin: string | null, trail: readonly Step[]) => ({
  '@type': 'BreadcrumbList',
  itemListElement: trail.map((step, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: step.name,
    item: siteOrigin ? siteOrigin + step.path : undefined,
  })),
});

export const breadcrumbList = (siteOrigin: string | null, trail: readonly Step[]) => ({
  '@context': 'https://schema.org',
  ...itemList(siteOrigin, trail),
});

const AVAILABILITY = { AVAILABLE: 'InStock', SOLD: 'SoldOut', UNAVAILABLE: 'OutOfStock' };

/**
 * schema.org Motorcycle (a Product) and breadcrumbs, only from published values. There is no
 * `Offer` without a published price, and ratings do not exist.
 */
export function motorcycleStructuredData(
  item: Motorcycle,
  siteOrigin: string | null,
  path: string,
): Record<string, unknown> {
  const { data } = item;
  const quantity = (value: number, unitCode: string) => ({
    '@type': 'QuantitativeValue',
    value,
    unitCode,
  });
  const motorcycle = {
    '@type': 'Motorcycle',
    name: item.title,
    sku: item.code ?? undefined,
    description: item.summary || item.description || undefined,
    brand: { '@type': 'Brand', name: item.brand },
    model: item.model,
    vehicleModelDate: String(item.year),
    ...(data.manufactureYear !== null && { productionDate: String(data.manufactureYear) }),
    color: data.color ?? undefined,
    itemCondition: `https://schema.org/${item.condition === 'NEW' ? 'New' : 'Used'}Condition`,
    ...(data.mileageKm !== null && { mileageFromOdometer: quantity(data.mileageKm, 'KMT') }),
    ...(data.displacementCc !== null && {
      vehicleEngine: {
        '@type': 'EngineSpecification',
        engineDisplacement: quantity(data.displacementCc, 'CMQ'),
      },
    }),
    image: siteOrigin ? item.images.map((image) => siteOrigin + image.url) : undefined,
    ...(data.offer && {
      offers: {
        '@type': 'Offer',
        price: data.offer.amount,
        priceCurrency: data.offer.currency,
        availability: `https://schema.org/${AVAILABILITY[item.availability]}`,
        url: siteOrigin ? siteOrigin + path : undefined,
      },
    }),
  };
  return {
    '@context': 'https://schema.org',
    '@graph': [
      motorcycle,
      itemList(siteOrigin, [
        { name: 'Inicio', path: '/' },
        { name: 'Motocicletas', path: '/motocicletas' },
        { name: item.title, path },
      ]),
    ],
  };
}
