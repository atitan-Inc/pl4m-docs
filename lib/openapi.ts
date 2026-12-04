import { createOpenAPI } from 'fumadocs-openapi/server';

/**
 * The public API document, and the one place its id is written.
 *
 * `openapi/pl4m.public.json` is derived from the snapshot by
 * `scripts/openapi-public.mjs` — never hand-edited, and not the snapshot
 * itself. See `openapi/SOURCE.md`.
 */
export const openapi = createOpenAPI({
  input: { 'pl4m': './openapi/pl4m.public.json' },
});
