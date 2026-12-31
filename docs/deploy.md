# Deploying docs.pl4m.com

A **Next.js static export served by Cloudflare Workers Static Assets** — the
same arrangement as pl4m.com, and deliberately so: one deploy story for the
zone, one set of commands to remember, one place to look when something is
wrong.

```bash
npm run build      # next build → out/ (prebuild regenerates the API reference)
npm run preview    # build, then serve out/ with wrangler dev on :8787
npm run deploy     # build, then wrangler deploy
```

`npm run deploy` needs `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in the
environment. The same token that deploys pl4m.com works: it can edit Workers
scripts and Workers routes on the `pl4m.com` zone, and deliberately **cannot
edit DNS**. The `docs` record is added by hand, which is why the Worker only
ever attaches to a hostname that already resolves.

## Deploys are automatic now

Production deploys happen via GitHub Actions
(`.github/workflows/ci.yml`) on every push or merge to `main`, using the
`CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` repo secrets — the same
scoped token described above (Workers scripts and routes on `pl4m.com`, no
DNS). The workflow can also be run by hand with `workflow_dispatch` when a
deploy needs to happen off-schedule — but a manual dispatch only deploys when
run against `main`; dispatched from any other branch, the deploy job is
skipped.

PRs only run the build job — typecheck, static export, `linkcheck`,
`seocheck` — aggregated into the one required check, `ci-ok`. **A PR never
deploys.** The deploy job redeploys the existing `pl4m-docs` Worker from the
exact `out/` the build job produced, and then runs the [Verifying a
deploy](#verifying-a-deploy) checklist below automatically; that checklist
stays the source of truth for what a good deploy looks like.

The manual commands in the rest of this doc remain as the **fallback** — for
when CI is down, or a deploy has to happen from a laptop. Nothing about them
changed.

## Deploy tags

After the deploy and its verification both pass, the deploy job tags the
deployed commit `deploy-YYYY-MM-DD.N` (UTC date, `N` counting that day's
deploys from 1, computed by `scripts/next-deploy-tag.sh`) and writes it to the
run's job summary. The tags are the record of what went live and when:
`git tag --list 'deploy-*' --sort=-creatordate | head`. A failed deploy or
failed verification is never tagged, and neither is a manual fallback deploy
unless you tag it yourself. See `RELEASING.md`.

## What is where

| | |
|---|---|
| Worker | `pl4m-docs`, Cloudflare Workers free plan |
| Route | `docs.pl4m.com/*`, declared in `wrangler.jsonc` |
| DNS | `docs.pl4m.com`, `AAAA 100::`, proxied — **already added** |
| Assets | `out/`, Cloudflare static assets |
| Worker script | **none** — see below |

`workers.dev` is **off**, for pl4m.com's reason: one canonical host. A
`*.workers.dev` copy would be a second address serving identical documentation,
and a search engine would eventually find it.

Routes live in `wrangler.jsonc` rather than the dashboard so a redeploy cannot
silently drop them. The route matches one hostname exactly: `docs.pl4m.com/*`
does not touch `pl4m.com`, `app.pl4m.com` or `vault.pl4m.com`, which are
different services on the same zone and must be left alone.

## There is no Worker script, and that is the difference from pl4m.com

pl4m.com has a ~40-line Worker in front of its assets because it has to redirect
`www` to the apex, and Cloudflare's static-asset `_redirects` file is path-based
and [explicitly does not support domain-level
redirects](https://developers.cloudflare.com/workers/static-assets/redirects/).

docs.pl4m.com has one hostname and nothing to redirect. So `main` is absent from
`wrangler.jsonc`, this is an **assets-only deployment**, and the request path
contains no code of ours at all. There is no `run_worker_first` either, because
there is no worker to run first.

If a redirect is ever needed here — a renamed page, a section that moved — it
belongs in a `_redirects` file in `public/`, which is path-based and is exactly
the case `_redirects` is for. Reach for a Worker script only if something
domain-level turns up.

## Why a static export

The same reason as pl4m.com: nothing on this site is decided per request. Every
page is prerendered from MDX in `content/docs/`, search is a static index the
browser queries locally, and there are no route handlers and no server actions.

It costs one thing, which is the next section.

## Publishing content means rebuilding

There is no CMS. A documentation change is a commit, and it arrives with a
deploy. That is the trade a static export makes and it is the right one here —
the pages are written next to the thing they document.

**The API reference is the part to watch.** It is generated at build time from
`openapi/pl4m.public.json`, which `scripts/openapi-public.mjs` derives from
`openapi/pl4m.json` — a **snapshot** of the write service's contract, copied in
by hand, with the operations that are not available yet removed. Its source
commit is recorded in `openapi/SOURCE.md`. Nothing fetches the contract at build
time, so:

- the write service can ship a change and this site will not notice;
- refreshing the snapshot is a commit, reviewable as a diff;
- a docs build is reproducible from this repo alone.

Refresh it with the steps in `openapi/SOURCE.md`, and read
`openapi/public.config.mjs` afterwards — a refresh that adds an endpoint adds it
to the public reference unless the exclusion list says otherwise.

## The checks

```bash
npm run build          # must pass; it type-checks too
npm run linkcheck      # every internal link and heading anchor in out/
npm run linkcheck -- --external   # also fetches the external ones
npm run seocheck       # the sitemap, the canonicals and the share cards
npm run lighthouse     # nine pages, mobile, against the preview
npm run screenshots    # docs/screenshots/, both themes
```

`seocheck` reads `out/` directly, like `linkcheck`: it walks every `<url>` in
the built sitemap and checks that something is served for it under the asset
layer's trailing-slash rules, that the page names exactly that URL as its
canonical, that its `og:image` is in the build and has an image extension, and
that the card type is `summary_large_image` — then the other way round, that
every page the build produced is in the sitemap. It also fails if `robots.txt`
does not name the sitemap, or if a `lastmod` is unparseable or in the future.

A **missing** `lastmod` is a warning rather than a failure. It is optional in
the protocol, and a shallow CI clone or an export from a tarball leaves git
with nothing to say about when a page changed — `app/sitemap.ts` emits nothing
in that case rather than a build timestamp claiming the whole site changed on
every deploy. Failing on it would mean a correct sitemap red in CI and green on
a laptop, which trains people to ignore the check. The summary line counts how
many carried one.

`linkcheck`, `lighthouse` and `screenshots` all read `out/` through the real
Worker rather than a dev server, because the asset layer's trailing-slash
handling, content types and compression are part of what they are checking.
Start `npm run preview` first; the last two expect it on `:8787` by default, or
wherever `PREVIEW_ORIGIN` points.

Measured on 2026-12-03, Lighthouse mobile, through `wrangler dev`:

| | |
|---|---|
| Accessibility / Best Practices / SEO | **100 / 100 / 100** on all nine pages |
| Performance | **100** on the written pages, **94–98** on the generated API pages |
| First Contentful Paint | 1.1–1.4s |
| Cumulative Layout Shift | 0 |

The API pages are the slow ones and will stay that way: they render a schema
viewer over a dereferenced document. `components/api-page.tsx` is where that was
cut down — no playground, three code samples rather than nine, and a Shiki
bundle with five languages in it instead of every language — which took the
client JavaScript from about 2.5MB to a quarter of that.

## Verifying a deploy

CI runs these checks automatically after every production deploy (the
`deploy` job in `.github/workflows/ci.yml`), plus an explicit assertion that
no `X-Robots-Tag: noindex` header appears. For a manual deploy, run them
yourself:

```bash
curl -sI https://docs.pl4m.com/ | head -1                 # 200
curl -sI https://docs.pl4m.com/connect/claude | head -1   # 200
curl -sI https://docs.pl4m.com/nope | head -1             # 404
curl -s  https://docs.pl4m.com/llms.txt | head -3         # the page index
curl -sI https://docs.pl4m.com/sitemap.xml | head -1      # 200 — it was a 404 until #2
curl -s  https://docs.pl4m.com/robots.txt                 # names the sitemap
curl -sI https://docs.pl4m.com/og/image.png | head -1     # 200, image/png

curl -sI https://pl4m.com/ | head -1                      # 200, untouched
curl -sI https://app.pl4m.com/ | head -1                  # 200, untouched
curl -sI https://vault.pl4m.com/ | head -1                # 404, untouched — that is its baseline
```

The last three are the hostnames on this zone that this Worker must never
affect. Check them after any route change.
