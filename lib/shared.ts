import { createGetUrl } from 'fumadocs-core/source';

export const appName = 'Platform docs';

/**
 * The docs are the whole site, so they live at the root rather than under
 * `/docs`. `docs.pl4m.com/connect/claude`, not `docs.pl4m.com/docs/connect/claude`.
 */
export const docsRoute = '/';

export const docsImageRoute = '/og';

/** Where the product lives. pl4m-site's `src/lib/app-url.ts` is the other copy. */
export const appUrl = 'https://app.pl4m.com';

/** The marketing site this one links back to. */
export const siteUrl = 'https://pl4m.com';

/** This site's own origin, for canonical URLs and OG tags. */
export const docsUrl = 'https://docs.pl4m.com';

const getImageUrl = createGetUrl(docsImageRoute);

export function getPageImageUrl(page: { slugs: string[]; locale?: string }) {
  const segments = [...page.slugs, 'image.png'];

  return { segments, url: getImageUrl(segments, page.locale) };
}
