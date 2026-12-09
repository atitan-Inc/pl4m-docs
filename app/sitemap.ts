import { execFileSync } from 'node:child_process';
import type { MetadataRoute } from 'next';
import { source } from '@/lib/source';
import { docsUrl } from '@/lib/shared';

/**
 * Emitted as a file by the static export, so it must be statically generated
 * rather than evaluated per request. There is no server here at all — see
 * `docs/deploy.md`.
 */
export const dynamic = 'force-static';

/**
 * docs.pl4m.com/sitemap.xml, which returned 404 until now.
 *
 * **Every page comes from `source`,** the same loader the pages themselves are
 * built from, so a page cannot exist without being listed and a list cannot
 * name a page that is gone. That includes the generated API reference under
 * `/api/`, which `scripts/openapi-pages.mjs` writes before the build — a
 * hand-kept list would have missed those the first time one was added.
 */
function lastCommit(path: string | undefined): Date | undefined {
  if (!path) return undefined;
  try {
    const iso = execFileSync('git', ['log', '-1', '--format=%cI', '--', path], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    if (!iso) return undefined;
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? undefined : date;
  } catch {
    return undefined;
  }
}

/**
 * The API reference pages are generated, and `.gitignore` excludes
 * `/content/docs/api/*.mdx` — so git has nothing to say about when
 * `api/artifacts` last changed. What it does have is the spec they are
 * generated from, which is the thing that actually changes when that page
 * does: `scripts/openapi-pages.mjs` writes them from `openapi/pl4m.json`
 * before every build.
 *
 * So a generated page inherits the spec's commit date. That is a real answer
 * rather than a convenient one — regenerating the page without touching the
 * spec produces an identical page.
 */
const API_SOURCE = 'openapi/pl4m.json';

/**
 * The index page's URL is `/`, and `${docsUrl}/` is not the string the page
 * calls canonical — Next resolves that against `metadataBase` and drops the
 * trailing slash, giving the bare origin. A sitemap entry whose canonical
 * points somewhere else is a sitemap entry a crawler discounts, so the two
 * are normalised to one form here rather than left to agree by luck.
 * `scripts/seocheck.mjs` compares them.
 */
const canonical = (url: string) => `${docsUrl}${url === '/' ? '' : url}`;

export default function sitemap(): MetadataRoute.Sitemap {
  const specDate = lastCommit(API_SOURCE);

  return source.getPages().map((page) => ({
    url: canonical(page.url),
    /**
     * The commit that last touched the page's own MDX file, the spec's date
     * for a generated one, and nothing at all if git cannot answer either —
     * a shallow CI clone, or an export from a tarball. `lastmod` is optional
     * in the protocol, and omitting it is honest where a build timestamp
     * would claim every page changed on every deploy.
     */
    lastModified: lastCommit(page.absolutePath) ?? specDate,
  }));
}
