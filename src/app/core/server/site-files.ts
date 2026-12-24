/** robots.txt and sitemap.xml. Without a configured domain no absolute URL is invented. */
export const STATIC_PATHS = ['/', '/nosotros', '/servicios', '/proyectos', '/galeria', '/contacto'];

export function robotsTxt(siteOrigin: string | null): string {
  const lines = ['User-agent: *', 'Disallow: /account', 'Disallow: /admin'];
  if (siteOrigin) lines.push(`Sitemap: ${siteOrigin}/sitemap.xml`);
  return `${lines.join('\n')}\n`;
}

export function sitemapXml(siteOrigin: string, paths: readonly string[]): string {
  const urls = paths.map((path) => `  <url><loc>${siteOrigin}${path}</loc></url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

/** Published detail pages. A failing list is skipped rather than breaking the sitemap. */
export async function detailPaths(apiOrigin: string | null, fetcher: typeof fetch = fetch) {
  if (!apiOrigin) return [];
  const sources = [
    ['services', '/servicios'],
    ['gallery', '/proyectos'],
  ];
  const lists = await Promise.all(
    sources.map(async ([resource, prefix]) => {
      try {
        const response = await fetcher(`${apiOrigin}/api/v1/public/${resource}?pageSize=100`, {
          signal: AbortSignal.timeout(4000),
        });
        if (!response.ok) return [];
        const body = (await response.json()) as { data?: { items?: { slug?: unknown }[] } };
        return (body.data?.items ?? []).flatMap(({ slug }) =>
          typeof slug === 'string' && /^[a-z0-9-]+$/.test(slug) ? [`${prefix}/${slug}`] : [],
        );
      } catch {
        return [];
      }
    }),
  );
  return lists.flat();
}
