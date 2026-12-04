/**
 * Lighthouse, mobile, against the real `out/` through the real Worker.
 *
 * `npm run preview` has to be running on the port below. It is deliberately the
 * Worker and not `next dev`: the asset layer's content types, compression and
 * trailing-slash handling are part of what is being measured, and a dev server
 * gets all three differently.
 *
 * The threshold is 90 on all four categories — the brief's bar. pl4m.com scores
 * 100/100/100/100, which is the bar to actually aim at; the difference is the
 * API reference pages, which carry a schema renderer that the marketing site
 * has no equivalent of.
 */

import { writeFileSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { createServer } from "node:net";

import lighthouse from "lighthouse";
import { chromium } from "playwright";

/**
 * A free port for the DevTools endpoint.
 *
 * Hard-coding one means two runs on the same machine silently measure each
 * other's browser: the second launch cannot bind the port, Lighthouse attaches
 * to the first one, and every score comes back 0. Asking the OS for a port
 * costs one line and makes that impossible.
 */
function freePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const origin = process.env.PREVIEW_ORIGIN ?? "http://localhost:8787";
const reportDir = join(root, "lighthouse");

/** One page of each kind, which is what the differences are between. */
const targets = [
  { path: "/", name: "home" },
  { path: "/quickstart", name: "quickstart" },
  { path: "/connect", name: "connect" },
  { path: "/connect/claude", name: "connect-claude" },
  { path: "/cli", name: "cli" },
  { path: "/api", name: "api-overview" },
  { path: "/api/publish", name: "api-publish" },
  { path: "/api/owners", name: "api-owners" },
  { path: "/concepts/plans-and-limits", name: "plans-and-limits" },
];

const THRESHOLD = 90;

// Without this, a preview that is not running produces nine reports that all
// say 0 and a threshold failure that looks like a performance regression.
try {
  const response = await fetch(origin, { method: "HEAD" });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
} catch (error) {
  console.error(
    `lighthouse: nothing is serving ${origin} (${error.message}).\n` +
      `Run \`npm run preview\` first, or set PREVIEW_ORIGIN.`,
  );
  process.exit(1);
}

await mkdir(reportDir, { recursive: true });

// Lighthouse drives Chrome over the DevTools protocol, so it needs a browser
// with the port open rather than a Playwright page.
const port = await freePort();
const browser = await chromium.launch({ args: [`--remote-debugging-port=${port}`] });

const rows = [];
let worst = 100;

for (const target of targets) {
  const result = await lighthouse(
    `${origin}${target.path}`,
    { port, output: ["json", "html"], logLevel: "error" },
    undefined,
  );

  const scores = Object.fromEntries(
    Object.entries(result.lhr.categories).map(([key, value]) => [
      key,
      Math.round(value.score * 100),
    ]),
  );
  const audits = result.lhr.audits;

  rows.push({
    page: target.path,
    ...scores,
    fcp: audits["first-contentful-paint"].displayValue,
    lcp: audits["largest-contentful-paint"].displayValue,
    tbt: audits["total-blocking-time"].displayValue,
    cls: audits["cumulative-layout-shift"].displayValue,
  });

  writeFileSync(join(reportDir, `${target.name}.html`), result.report[1]);
  worst = Math.min(worst, ...Object.values(scores));
}

await browser.close();

const columns = ["page", "performance", "accessibility", "best-practices", "seo", "fcp", "lcp", "tbt", "cls"];
const width = (column) =>
  Math.max(column.length, ...rows.map((row) => String(row[column]).length));
const widths = Object.fromEntries(columns.map((column) => [column, width(column)]));
const line = (cells) =>
  columns.map((column) => String(cells[column]).padEnd(widths[column])).join("  ");

console.log(line(Object.fromEntries(columns.map((c) => [c, c]))));
for (const row of rows) console.log(line(row));
console.log(`\nlowest score: ${worst}  (threshold ${THRESHOLD})`);
console.log(`reports: lighthouse/*.html`);

if (worst < THRESHOLD) {
  console.error(`\nlighthouse: a category scored ${worst}, below ${THRESHOLD}.`);
  process.exit(1);
}
