import type { MetadataRoute } from 'next';
import { docsUrl } from '@/lib/shared';

export const dynamic = 'force-static';

/**
 * There was no robots.txt either, which meant the sitemap had no way of being
 * found except by guessing its name.
 *
 * Everything here is meant to be indexed: the whole site is documentation, and
 * the `/llms.txt`, `/llms-full.txt` and `/llms.mdx/…` routes are published for
 * machines to read on purpose. So there is nothing to disallow, and saying so
 * explicitly is better than an empty file somebody later reads as an oversight.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/' }],
    sitemap: `${docsUrl}/sitemap.xml`,
  };
}
