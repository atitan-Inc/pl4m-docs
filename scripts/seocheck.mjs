/**
 * Check what a search engine and a social crawler see.
 *
 * Like `linkcheck.mjs`, it reads `out/` rather than `content/`, because what
 * matters is the page a crawler is served: a canonical Next resolved against
 * `metadataBase`, a card route that `generateStaticParams` did or did not
 * produce, and a sitemap entry for a page that `meta.json` renamed are all
 * visible here and none of them are visible in the MDX.
 *
 * **Everything is driven off the sitemap**, which is the site's own statement
 * of which URLs exist and are worth indexing. If a page is in it, it has to be
 * served, name itself as canonical, and carry a card that is really there. If
 * a built page is missing from it, that is the same bug from the other side —
 * `/sitemap.xml` returned a 404 until this PR, so every page was missing.
 *
 *   npm run seocheck     # after npm run build
 */

import { readFileSync } from 'node:fs';
import { readdir } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'out');

async function walk(directory) {
  const found = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) found.push(...(await walk(path)));
    else found.push(path);
  }
  return found;
}

const files = await walk(out);
const assets = new Set(files.map((file) => `/${relative(out, file)}`));

/** What a request for `path` is served, under the Worker's asset rules —
 *  `html_handling: auto-trailing-slash`, per `wrangler.jsonc`. */
function served(path) {
  const clean = path.replace(/\/$/, '') || '/';
  for (const candidate of [
    `${clean}.html`,
    `${clean}/index.html`,
    clean === '/' ? '/index.html' : null,
    clean,
  ]) {
    if (candidate && assets.has(candidate)) return candidate;
  }
  return null;
}

const problems = [];
const warnings = [];
const fail = (message) => problems.push(message);

/**
 * A warning is a thing to look at, not a thing to stop on.
 *
 * `lastmod` is the only one so far, and it is optional in the protocol: a
 * shallow CI clone or an export from a tarball leaves git with nothing to say
 * about when a page changed, and `app/sitemap.ts` emits no `lastmod` rather
 * than a build timestamp claiming the whole site changed on every deploy.
 * Failing the build for that would mean a correct sitemap red in CI and green
 * on a laptop, which trains people to ignore it.
 *
 * An unparseable or future `lastmod` is still a failure. Those are not git
 * being quiet; they are a wrong date being published.
 */
const warn = (message) => warnings.push(message);

/* --- the sitemap ---------------------------------------------------------- */

const sitemapPath = join(out, 'sitemap.xml');
let xml;
try {
  xml = readFileSync(sitemapPath, 'utf8');
} catch {
  console.error('No out/sitemap.xml. Run `npm run build` first.');
  process.exit(1);
}

const entries = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((match) => ({
  loc: /<loc>([^<]+)<\/loc>/.exec(match[1])?.[1],
  lastmod: /<lastmod>([^<]+)<\/lastmod>/.exec(match[1])?.[1],
}));

if (entries.length < 10) fail(`only ${entries.length} URLs in the sitemap`);

/* --- robots --------------------------------------------------------------- */

const robots = assets.has('/robots.txt') ? readFileSync(join(out, 'robots.txt'), 'utf8') : '';
if (!robots) fail('there is no robots.txt');
else if (!robots.includes('/sitemap.xml')) fail('robots.txt does not name the sitemap');

/* --- every page in the sitemap, and every sitemap entry a page ------------ */

/** Every HTML page the build produced, as a site path. 404 is not a page. */
const builtPages = files
  .filter((file) => file.endsWith('.html'))
  .map((file) => `/${relative(out, file)}`)
  .filter((path) => path !== '/404.html' && !path.endsWith('/_not-found.html'))
  .map((path) => path.replace(/\.html$/, '').replace(/\/index$/, '') || '/')
  .map((path) => (path === '' ? '/' : path));

const listed = new Set(entries.map((entry) => new URL(entry.loc).pathname || '/'));
for (const page of builtPages) {
  if (!listed.has(page)) fail(`${page} was built but is not in the sitemap`);
}

for (const entry of entries) {
  const path = new URL(entry.loc).pathname || '/';
  const file = served(path);
  if (!file) {
    fail(`${path} is in the sitemap but nothing is served for it`);
    continue;
  }
  if (!entry.lastmod) {
    warn(`${path} has no lastmod (git had nothing to say about it)`);
  } else {
    const date = new Date(entry.lastmod);
    if (Number.isNaN(date.getTime())) fail(`${path} has lastmod "${entry.lastmod}"`);
    // A lastmod in the future is the shape a build-time "now" takes when a
    // clock is wrong, and a crawler reads it as noise.
    else if (date.getTime() > Date.now() + 86_400_000) {
      fail(`${path} has a lastmod in the future: ${entry.lastmod}`);
    }
  }

  const html = readFileSync(join(out, file.slice(1)), 'utf8');

  const canonicals = [...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map((m) => m[1]);
  if (canonicals.length !== 1) fail(`${path} has ${canonicals.length} canonical tags`);
  else if (canonicals[0] !== entry.loc) {
    fail(`${path} is canonical at ${canonicals[0]}, but the sitemap says ${entry.loc}`);
  }

  const image = /<meta property="og:image" content="([^"]+)"/.exec(html)?.[1];
  if (!image) fail(`${path} has no og:image`);
  else if (!image.startsWith('https://')) fail(`${path}'s og:image is relative: ${image}`);
  else {
    const imagePath = new URL(image).pathname;
    if (!assets.has(imagePath)) fail(`${path}'s og:image is not in the build: ${imagePath}`);
    // Extensionless means no Content-Type from the asset server, and no
    // crawler renders an image it was not told is an image. There is no
    // Worker here to set one — see the note in `app/layout.tsx`.
    else if (!/\.(png|jpe?g|webp|gif)$/.test(imagePath)) {
      fail(`${path}'s og:image has no image extension: ${imagePath}`);
    }
  }

  const card = /<meta name="twitter:card" content="([^"]+)"/.exec(html)?.[1];
  if (card !== 'summary_large_image') fail(`${path} has twitter:card "${card}"`);

  const title = /<meta property="og:title" content="([^"]+)"/.exec(html)?.[1];
  if (!title) fail(`${path} has no og:title`);
}

/* --- the 404 shares as something ------------------------------------------ */

if (assets.has('/404.html')) {
  const html = readFileSync(join(out, '404.html'), 'utf8');
  if (!/<meta property="og:image"/.test(html)) fail('the 404 page has no og:image');
}

/* --- report --------------------------------------------------------------- */

if (warnings.length) {
  console.warn(`seocheck: ${warnings.length} warning(s):\n`);
  for (const warning of warnings) console.warn(`  ${warning}`);
  console.warn('');
}

if (problems.length) {
  console.error(`${problems.length} problem(s):\n`);
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}

const dated = entries.filter((entry) => entry.lastmod).length;
console.log(
  `seocheck: ${entries.length} URLs in the sitemap, each served, canonical to itself, ` +
    `with a card that exists. ${dated}/${entries.length} carry a lastmod. ` +
    `robots.txt names the sitemap.`,
);
