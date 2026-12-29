# Where `pl4m.json` came from

`pl4m.json` is a **snapshot**, copied byte for byte out of the write service's
repo. It is not imported across repos and not fetched at build time: a docs
build has to be reproducible from this repo alone, and a reference that
regenerated itself from a moving contract would change without a commit.

| | |
|---|---|
| Source file | `contracts/openapi.json` (private repo) |
| Source commit | `79e8c5526424c083df45f54fe33a880475f24e5b` (`pl4m-app` tag `v1.2.2`, tagged 2026-12-29) |
| Commit that last changed the contract | `0f01aed701118c47d402e5142f291c894a0129b0`, 2026-12-29 (#303) |
| Snapshot `sha256` | `b364be4e41fbea2fe59b38782f04eda989277bf79893809db1002c8886a3d3f4` |
| Taken | 2026-12-29, from the `v1.2.2` tag |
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
server, declaring the bearer scheme, overriding the contact address — is a
reviewable transform rather than a hand edit to a generated document.
