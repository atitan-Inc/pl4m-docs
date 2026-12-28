# Where `pl4m.json` came from

`pl4m.json` is a **snapshot**, copied byte for byte out of the write service's
repo. It is not imported across repos and not fetched at build time: a docs
build has to be reproducible from this repo alone, and a reference that
regenerated itself from a moving contract would change without a commit.

| | |
|---|---|
| Source file | `contracts/openapi.json` (private repo) |
| Source commit | `cc9fb5f57f72ec29de63187f00dc6e024c676cc7` (the head of `pl4m-app` #241, not merged yet: retake from `origin/main` before this publishes) |
| Commit that last changed the contract | `fb91123f0f3fe0d03bdd7e755ab92c8400bd6d54`, 2026-12-28 |
| Snapshot `sha256` | `c71d70ac71481ac49a8710bdfdebd3c6e95ab38a4f4e0d861159c7faa42e988a` |
| Taken | 2026-12-28, for the release that carries #241 (v1.3.0 assumed) |
| OpenAPI version | 3.1.0 |

This snapshot is byte-identical to the source file. The hand edits the
2026-12-19 snapshot needed ahead of the rename are gone.

## Refreshing it

```sh
cp <write-service>/contracts/openapi.json openapi/pl4m.json
npm run api            # re-derives openapi/pl4m.public.json and content/docs/api/
```

Then update the three identifiers above, and re-read
`openapi/public.config.mjs`: a refresh that adds an endpoint adds it to the
**public** reference unless the exclusion list says otherwise. That is the
intended default — a new public endpoint should show up — but it means the
exclusion list is the thing to look at after every refresh, which is why the
script prints what it kept and what it dropped.

## The build never reads this file directly

`scripts/openapi-public.mjs` derives `openapi/pl4m.public.json` from it, and
the reference is generated from *that*. The two-file split is the point: this
one stays a verbatim copy that can be diffed against its source, and every
edit a docs build needs — dropping internal endpoints, naming the public
server, declaring the bearer scheme — is a reviewable transform rather than a
hand edit to a generated document.
