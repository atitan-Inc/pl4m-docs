# Where `pl4m.json` came from

`pl4m.json` is a **snapshot**, copied byte for byte out of the write service's
repo. It is not imported across repos and not fetched at build time: a docs
build has to be reproducible from this repo alone, and a reference that
regenerated itself from a moving contract would change without a commit.

| | |
|---|---|
| Source file | `contracts/openapi.json` (private repo) |
| Source commit | `8d664c17b21aad89ef4bd0ece10a902ae6c0710e` (`pl4m-app` #264, **not merged yet: refresh again before this PR leaves HOLD**) |
| Commit that last changed the contract | the same, 2026-12-27 |
| Snapshot `sha256` | `f60e4f3a2446cb0533193ecf50a8c8396d62526e1f6cef5df0df003f55e2cf54` |
| Taken | 2026-12-27, for v1.3.0 |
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
