# Where `pl4m.json` came from

`pl4m.json` is a **snapshot** of the contract in the write service's repo.
It is not imported across repos and not fetched at build time: a docs build has to be reproducible from this repo alone, and a reference that
regenerated itself from a moving contract would change without a commit.

| | |
|---|---|
| Source file | `contracts/openapi.json` (private repo) |
| Source commit | `2c9e728d3bfe2b40a97ac72b10311556da5f2273` (`pl4m-app` main, 2026-12-31, #353; not a tag) |
| Commit that last changed the contract | the same commit |
| Original `sha256` | `acd403c3d607b07bfcd8f3b90e34f055ea59170caf9ec6aed4b4a0b1c9c9ad13` |
| This file's `sha256` | `9b094e7e817706910a84f9ff7aaf9991f17d1995f9701d3b89eb193adac7c91d` |
| Taken | 2026-12-31, from that commit |
| OpenAPI version | 3.1.0 |

**TODO: re-take from the `v1.2.5` tag before merging.**

This snapshot is not byte-identical to the source file: operations that are not
available yet are removed.

## Refreshing it

```sh
# This repo is public: remove what is not available yet before you commit.
cp <write-service>/contracts/openapi.json openapi/pl4m.json
npm run api            # re-derives openapi/pl4m.public.json and content/docs/api/
```

Then update the identifiers above, and re-read
`openapi/public.config.mjs`: a refresh that adds an endpoint adds it to the
**public** reference unless the exclusion list says otherwise. That is the
intended default — a new public endpoint should show up — but it means the
exclusion list is the thing to look at after every refresh, which is why the
script prints what it kept and what it dropped.

## The build never reads this file directly

`scripts/openapi-public.mjs` derives `openapi/pl4m.public.json` from it, and
the reference is generated from *that*. The two-file split is the point: this
one can be diffed against its source, and every edit a docs build needs — dropping internal endpoints, naming the public
server, declaring the bearer scheme, overriding the contact address — is a
reviewable transform rather than a hand edit to a generated document.
