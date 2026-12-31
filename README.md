[![ci](https://github.com/atitan-Inc/pl4m-docs/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/atitan-Inc/pl4m-docs/actions/workflows/ci.yml) [![deploys](https://img.shields.io/badge/deploys-tags-informational)](https://github.com/atitan-Inc/pl4m-docs/tags) [![@pl4m/cli](https://img.shields.io/npm/v/@pl4m/cli)](https://www.npmjs.com/package/@pl4m/cli)

[Docs](https://docs.pl4m.com) · [Website](https://pl4m.com) · [Changelog](https://github.com/atitan-Inc/pl4m-docs/tags)

# pl4m-docs

This repository is the source of docs.pl4m.com; if you want to read the
documentation, go to <https://docs.pl4m.com>, not here.

### → [Read the docs at docs.pl4m.com](https://docs.pl4m.com)

## Found a mistake?

[Open an issue](https://github.com/atitan-Inc/pl4m-docs/issues/new) or send a
pull request. Every page on the site is an `.mdx` file under `content/docs/`,
and the page's URL gives you the file:

| Page | File |
|---|---|
| <https://docs.pl4m.com/quickstart> | [`content/docs/quickstart.mdx`](content/docs/quickstart.mdx) |
| <https://docs.pl4m.com/concepts/tags> | [`content/docs/concepts/tags.mdx`](content/docs/concepts/tags.mdx) |
| <https://docs.pl4m.com/connect> (a section's first page) | [`content/docs/connect/index.mdx`](content/docs/connect/index.mdx) |

- The API reference pages under `content/docs/api/` are generated and not
  committed (except `index.mdx`): fix those through the config in
  [`openapi/`](openapi).
- PR titles must be [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/),
  for example `docs: fix the publish example`. CI checks it.
- Found a security issue? Don't open an issue; see [SECURITY.md](SECURITY.md).

## Developing

[Fumadocs](https://fumadocs.dev) on Next.js, exported statically and served by
Cloudflare Workers Static Assets. CI uses Node 22.

```sh
npm install
npm run dev          # localhost:3000
npm run build        # type-checks, then writes out/
npm run preview      # build, then serve out/ through wrangler on localhost:8787
```

The checks:

```sh
npm run build
npm run linkcheck                  # internal links and heading anchors in out/; build first
npm run linkcheck -- --external    # also fetches external URLs
npm run emailcheck                 # no retired contact address in a tracked file, except the openapi/pl4m.json snapshot
npm run lighthouse                 # needs `npm run preview` running
npm run screenshots                # ditto; writes docs/screenshots/
```

Every merge to `main` deploys the site; see [RELEASING.md](RELEASING.md).

### Where things are

| | |
|---|---|
| `content/docs/` | every page, as MDX; each folder's `meta.json` sets the sidebar order |
| `openapi/pl4m.json` | the API contract the reference is generated from; a snapshot of the service's contract with the operations that are not available yet removed. Change it only by [refreshing it](openapi/SOURCE.md) |
| `openapi/public.config.mjs` | what the public reference leaves out, and why; also its contact address |
| `openapi/descriptions.config.mjs` | replacement text for API descriptions |
| `scripts/` | the reference generator and the checks |
| `docs/deploy.md` | the deploy, and the checks in detail |

### Writing a page

Add an `.mdx` file under `content/docs/` with `title` and `description`
frontmatter, and list it in the folder's `meta.json`. Two rules:

- **Don't invent anything.** If it is not confirmed in a source, it is a stub
  that says so.
- **No architecture, vendors or internal token formats** beyond what a public
  API caller needs.
