# Where `pl4m.json` came from

`pl4m.json` is a **snapshot**, copied byte for byte out of the write service's
repo. It is not imported across repos and not fetched at build time: a docs
build has to be reproducible from this repo alone, and a reference that
regenerated itself from a moving contract would change without a commit.

| | |
|---|---|
| Source file | `contracts/openapi.json` (private repo) |
| Source commit | `302d36898d43103648ba21a2665eddef60283237` (`pl4m-app` `origin/main`) |
| Commit that last changed the contract | `4bb83c54d1c6787907b31e80fe4cf3b00d360f4a`, 2026-12-19 |
| Snapshot `sha256` | `84447e485aee2dc12b5c871c006a5d7c9fba9fa8fccb60e1d2c23242ba6e92f0` (after the rename edit below) |
| Taken | 2026-12-19 |
| OpenAPI version | 3.1.0 |

**One deliberate divergence from the source commit (2026-12-22).** The app repo
is being renamed to `pl4m-app` (old prefix → `pl4m_*`), and this snapshot was
edited to match ahead of that rename's contract refresh: SQL/function names in
descriptions (`pl4m_*`), the `PL4M_*` env var, the health `service` constant
(`pl4m-api`), the placeholder hostname (`example.com`), a quoted decision's
attribution, and `info.contact` (aTitan Inc., `info@atitan.tech`,
`github.com/atitan-Inc/pl4m-app`). The source snapshot `sha256` was
`74b910c4eaac60c0f8478cad53f8521b5911a4237b97b85496c24543ab5747bc`. The next
refresh from `pl4m-app` should be byte-identical to its contract again; if
the old names reappear in a diff, the app's contract has not been renamed yet.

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
