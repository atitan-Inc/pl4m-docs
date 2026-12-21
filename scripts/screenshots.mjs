/**
 * The screenshots in `docs/screenshots/`.
 *
 * Taken against `npm run preview` — the real `out/` through the real Worker —
 * so what is in the PR is what a reader gets, not what a dev server renders.
 *
 * Both themes for each page, because the dark palette is this repo's own:
 * pl4m.com is light only, so there was nothing to copy and a screenshot is the
 * only review anybody can do of it.
 */

import { mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { chromium } from "playwright";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const origin = process.env.PREVIEW_ORIGIN ?? "http://localhost:8787";
const target = join(root, "docs", "screenshots");

const shots = [
  { path: "/", name: "home" },
  { path: "/connect", name: "connect-mcp" },
  { path: "/connect/claude", name: "connect-claude" },
  { path: "/api/publish", name: "api-publish" },
  { path: "/cli", name: "cli" },
  { path: "/concepts/teams", name: "teams" },
  { path: "/concepts/plans-and-limits", name: "plans-and-limits" },
];

await mkdir(target, { recursive: true });

const browser = await chromium.launch();

for (const theme of ["light", "dark"]) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 950 },
    deviceScaleFactor: 2,
    colorScheme: theme,
  });

  for (const shot of shots) {
    const page = await context.newPage();
    await page.goto(`${origin}${shot.path}`, { waitUntil: "networkidle" });
    // Fumadocs stores the theme in localStorage and applies `.dark` on the
    // html element; `colorScheme` above only sets the media query, so the
    // class is set directly to be sure of what is being photographed.
    await page.evaluate((mode) => {
      document.documentElement.classList.toggle("dark", mode === "dark");
    }, theme);
    await page.waitForTimeout(250);
    await page.screenshot({ path: join(target, `${shot.name}-${theme}.png`) });
    console.log(`screenshot: docs/screenshots/${shot.name}-${theme}.png`);
    await page.close();
  }

  await context.close();
}

await browser.close();
