/**
 * Check every internal link in the built site.
 *
 * It reads `out/`, not `content/`, so it checks what a reader will actually
 * click: a relative link that Fumadocs resolved, a heading anchor that the
 * slugger renamed, and a path that only exists because of a `meta.json` are all
 * visible here and none of them are visible in the MDX.
 *
 * What it does NOT do is fetch external URLs. A docs build that fails because
 * somebody else's site is down is a build that gets ignored; `--external` asks
 * for that check explicitly, for when you want it.
 */

import { readFileSync } from "node:fs";
import { readdir } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "out");
const checkExternal = process.argv.includes("--external");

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

/** What a request for `href` would be served, under the Worker's asset rules. */
function resolves(href) {
  if (assets.has(href)) return true;
  // `html_handling: auto-trailing-slash` serves `/connect` from `connect.html`
  // and `/connect/` from `connect/index.html`.
  const bare = href.replace(/\/$/, "");
  return (
    assets.has(`${bare}.html`) ||
    assets.has(`${bare}/index.html`) ||
    (bare === "" && assets.has("/index.html"))
  );
}

const pages = files.filter((file) => file.endsWith(".html"));

/** Every `id` in a document, which is what an anchor has to find. */
function idsOf(html) {
  const ids = new Set();
  for (const [, id] of html.matchAll(/\sid="([^"]+)"/g)) ids.add(id);
  return ids;
}

const idsByPage = new Map();
for (const page of pages) {
  idsByPage.set(`/${relative(out, page)}`, idsOf(readFileSync(page, "utf8")));
}

function idsFor(href) {
  const bare = href.replace(/\/$/, "");
  for (const candidate of [
    `${href}`,
    `${bare}.html`,
    `${bare}/index.html`,
    bare === "" ? "/index.html" : "",
  ]) {
    if (candidate && idsByPage.has(candidate)) return idsByPage.get(candidate);
  }
  return undefined;
}

const problems = [];
const external = new Set();
let checked = 0;

for (const page of pages) {
  const url = `/${relative(out, page)}`;
  const html = readFileSync(page, "utf8");
  const here = idsByPage.get(url);

  for (const [, raw] of html.matchAll(/<a\b[^>]*?\shref="([^"]*)"/g)) {
    const href = raw.replace(/&amp;/g, "&");
    if (href === "" || href.startsWith("mailto:") || href.startsWith("tel:")) continue;

    if (/^https?:\/\//.test(href)) {
      external.add(href);
      continue;
    }
    // A protocol-relative or unknown-scheme link is neither ours to check nor
    // something this site should be emitting.
    if (href.startsWith("//") || /^[a-z][a-z0-9+.-]*:/i.test(href)) {
      problems.push({ page: url, href, why: "not an http(s) or site-relative link" });
      continue;
    }

    checked += 1;

    if (href.startsWith("#")) {
      const id = decodeURIComponent(href.slice(1));
      if (id && !here.has(id)) {
        problems.push({ page: url, href, why: "no element with that id on this page" });
      }
      continue;
    }

    // Relative hrefs are resolved against the page's own directory, the same
    // way a browser resolves them.
    const [path, hash] = href.split("#");
    const target = path.startsWith("/")
      ? path
      : `/${relative(out, resolve(dirname(page), path))}`;

    if (!resolves(target)) {
      problems.push({ page: url, href, why: `nothing is served at ${target}` });
      continue;
    }
    if (hash) {
      const ids = idsFor(target);
      if (ids && !ids.has(decodeURIComponent(hash))) {
        problems.push({ page: url, href, why: `${target} has no id "${hash}"` });
      }
    }
  }
}

if (checkExternal) {
  console.log(`linkcheck: fetching ${external.size} external URLs`);
  await Promise.all(
    [...external].map(async (href) => {
      try {
        const response = await fetch(href, { method: "HEAD", redirect: "follow" });
        if (!response.ok) {
          problems.push({ page: "(external)", href, why: `HTTP ${response.status}` });
        }
      } catch (error) {
        problems.push({ page: "(external)", href, why: error.message });
      }
    }),
  );
}

console.log(
  `linkcheck: ${pages.length} pages, ${checked} internal links, ` +
    `${external.size} distinct external URLs${checkExternal ? " (fetched)" : " (not fetched)"}`,
);

if (problems.length > 0) {
  console.error(`\nlinkcheck: ${problems.length} broken:`);
  for (const problem of problems) {
    console.error(`  ${problem.page}  →  ${problem.href}\n      ${problem.why}`);
  }
  process.exit(1);
}

console.log("linkcheck: every internal link and anchor resolves");
