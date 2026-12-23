[![ci](https://github.com/atitan-Inc/pl4m-docs/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/atitan-Inc/pl4m-docs/actions/workflows/ci.yml) [![deploys](https://img.shields.io/badge/deploys-tags-informational)](https://github.com/atitan-Inc/pl4m-docs/tags) [![@pl4m/cli](https://img.shields.io/npm/v/@pl4m/cli)](https://www.npmjs.com/package/@pl4m/cli) · [Docs](https://docs.pl4m.com) · [Website](https://pl4m.com) · [Changelog](https://github.com/atitan-Inc/pl4m-docs/tags)

# pl4m-docs

The source of [docs.pl4m.com](https://docs.pl4m.com): how to publish to pl4m
from an agent, a terminal (the `@pl4m/cli`) or the API.
Owned by aTitan Inc. Every merge to `main` deploys; see [RELEASING.md](RELEASING.md).

[Fumadocs](https://fumadocs.dev) on Next.js, exported statically and served by
Cloudflare Workers Static Assets. The same stack as
[pl4m.com](https://pl4m.com), down to the design tokens.

```sh
npm install
npm run dev          # localhost:3000
npm run build        # → out/
npm run preview      # build, then serve out/ through the real Worker
```

## Where things are

| | |
|---|---|
| `content/docs/` | every page, as MDX. `meta.json` fixes the order |
| `content/docs/api/` | the API reference — **generated**, except `index.mdx` and `meta.json` |
| `openapi/pl4m.json` | a verbatim snapshot of the write service's contract. See `openapi/SOURCE.md` |
| `openapi/public.config.mjs` | what the public reference leaves out, with a reason for each entry |
| `openapi/descriptions.config.mjs` | the guard that keeps internal writing out of it, and the replacements |
| `scripts/` | the snapshot transform, the page generator, the link checker, Lighthouse, screenshots |
| `docs/deploy.md` | the deploy, and the checks |

## The checks

```sh
npm run build                      # type-checks as it goes
npm run linkcheck                  # internal links and heading anchors
npm run linkcheck -- --external    # also fetches external URLs
npm run lighthouse                 # needs `npm run preview` running
npm run screenshots                # ditto; writes docs/screenshots/
```

## Writing a page

Add an `.mdx` file under `content/docs/`, with `title` and `description`
frontmatter, and list it in the folder's `meta.json`. An `icon` must be one of
the seven named in `lib/source.ts`.

Two rules this site holds itself to:

- **Don't invent anything.** If it is not confirmed in a source, it is a stub
  that says so.
- **No architecture, vendors, internal token formats or database details**
  beyond what a public API caller needs. For the generated reference that rule
  is enforced by `openapi/descriptions.config.mjs`, which fails the build rather
  than publishing prose it does not recognise.
