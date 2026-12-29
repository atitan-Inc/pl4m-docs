# Where `pl4m.json` came from

`pl4m.json` is a **snapshot**, copied byte for byte out of the write service's
repo. It is not imported across repos and not fetched at build time: a docs
build has to be reproducible from this repo alone, and a reference that
regenerated itself from a moving contract would change without a commit.

| | |
|---|---|
| Source file | `contracts/openapi.json` (private repo) |
| Source commit | `71c63068695185c316d6fc4020e71e1b6a6bb82a` (`pl4m-app` tag `v1.2.1`, live 2026-12-28) |
| Commit that last changed the contract | `c7ec807f3361f24d102cba140c2fe0a7209be153`, 2026-12-28 (#241) |
| Snapshot `sha256` | `b205079fa5e19d0bcff0e5fe310ea391ed63cb40cbef3b41239173d606bba880` (after the contact edit below) |
| Taken | 2026-12-28, from the `v1.2.1` tag |
| OpenAPI version | 3.1.0 |

**A second deliberate divergence from the source commit (2026-12-29).** One
value was edited by hand: `info.contact.email` is `info@pl4m.site`, the docs'
general contact address, where the source still has the older aTitan address.
Everything else is byte-identical to the source file. Before the edit the
snapshot's `sha256` was
`78af43b58afa71f2d79faf6409f97b659ef9d32fd7daab5bdb26b303f144252c`, the same as
the source; `shasum -a 256 openapi/pl4m.json` prints the current one. The next
refresh from `pl4m-app` will bring the old address back until `pl4m-app`'s own
contract is changed. `npm run emailcheck` fails when that happens: make this
edit again, or drop this note once the contract has the new address.

The first divergence (2026-12-22), the hand edits the 2026-12-19 snapshot
needed ahead of the rename, is gone: later refreshes replaced it.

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
one stays a copy that can be diffed against its source (verbatim but for the
contact edit above), and every edit a docs build needs — dropping internal
endpoints, naming the public server, declaring the bearer scheme — is a
reviewable transform rather than a hand edit to a generated document.
