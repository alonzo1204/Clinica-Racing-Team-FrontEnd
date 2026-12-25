import { ContentImage } from '@api/content.models';

/**
 * Editorial photographs shipped with the site (public/assets/photos, credited on /creditos).
 * They decorate pages and flyers; they are never presented as a product the shop sells.
 */
export function photo(name: string, alt = ''): ContentImage {
  const url = (width: number) => `/assets/photos/${name}-${width}.webp`;
  return { id: name, url: url(1280), srcset: `${url(640)} 640w, ${url(1280)} 1280w`, alt };
}
