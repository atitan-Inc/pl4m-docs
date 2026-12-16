/**
 * Generate the API reference pages from the public document.
 *
 * One page per tag rather than per operation: the surface is dozens of operations in
 * a dozen groups, and a sidebar of 40 entries would bury the six pages of this site
 * that a person actually reads first. `openapi/public.config.mjs` carries the
 * group names and their one-liners.
 *
 * The output is generated, gitignored and rebuilt by `prebuild`, so the
 * reference cannot drift from `openapi/pl4m.public.json`: there is no
 * committed copy of it to go stale.
 */

import { generateFiles } from 'fumadocs-openapi';
import { openapi } from '../lib/openapi.ts';

await generateFiles({
  input: openapi,
  output: './content/docs/api',
  per: 'tag',
  // Hand-written: `content/docs/api/meta.json` fixes the order and the group
  // title, which a generated one would not.
  meta: false,
});

console.log('openapi: wrote content/docs/api/');
