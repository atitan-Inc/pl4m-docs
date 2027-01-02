# Where `pl4m.json` came from

`pl4m.json` is a **snapshot** of the contract in the write service's repo, with
four operations added from two later releases. It is not imported across repos and
not fetched at build time: a docs build has to be reproducible from this repo
alone, and a reference that regenerated itself from a moving contract would
change without a commit.

| | |
|---|---|
| Source file | `contracts/openapi.json` (private repo) |
| Base | `95c9285292316fe20aef4a5e6d06a033be0e13c3` (`pl4m-app` tag `v1.2.4`), the whole contract, `sha256` `fcf1a26cd3fd283e28364e4e349ab7248e18eb94e225539a1f907bcfba99105e` |
| Added from | `c53de8e371ba28a28550b55e6979f6b02de00ba9` (`pl4m-app` tag `v1.2.5`), only what is listed below |
| Added from | `d30babd237eb1d183eb4a940c0d07dd1be64d6c7` (`pl4m-app`, not released yet: take it again from tag `vX.Y.Z` before merging), only what is listed below |
| This file's `sha256` | `3a716238bad79e195439c20f04448511919607793259e11f15b666fef613156c` |
| Taken | 2026-12-31 (the base) and 2027-01-01 and 2027-01-02 (the additions) |
| OpenAPI version | 3.1.0 |

**This file is not byte-identical to the contract at either tag.** Everything in
it is as at `v1.2.4`, except these additions from `v1.2.5`:

- `POST /v1/owners/{owner_id}/members/{user_id}/deactivate` and
  `POST /v1/owners/{owner_id}/members/{user_id}/reactivate`
- the schemas they need: `DeactivatedMember`, `ReactivateMemberRequest`,
  `ReactivatedMemberResponse` and `SkippedWorkspace`
- `MEMBER_DEACTIVATED` in `ErrorCode`, and `member` in `ErrorItem`

`ReactivatedMemberResponse` leaves out one field of the source and words
`added_by` as `MemberResponse` does here, because both mention a feature that is
switched off.

And these from `vX.Y.Z`, exactly as the contract has them:

- `POST /v1/connect/start` and `POST /v1/connect/finish`
- the schemas they need: `ConnectStartRequest`, `ConnectStartResponse`,
  `ConnectFinishRequest` and `ConnectFinishResponse`

`POST /v1/connect/decision` is left out: it takes a signed-in person and no API
credential. The next full copy brings it, so it needs an `exclude` rule then.

So the reference does not have the other changes of 1.2.5 yet, such as
`base_version_id` on a publish, or `deactivated` when a member is removed.

## Do not copy the `v1.2.5` contract in whole

It has 19 operations of features that are switched off. This repo is public, and
`public.config.mjs` has no rule for them yet, so a plain copy would publish them
twice: in this file and in the reference. Before the next full refresh:

1. Add an `exclude` rule for each of them, and `withheldNames` entries for the
   fields, error codes and audit values that go with them.
2. Remove them from the copy before you commit it. The rules keep them out of the
   reference, not out of this file.

## Refreshing it

```sh
# Only after the section above is done. This repo is public.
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
one can be diffed against its source, and every edit a docs build needs — dropping internal endpoints, removing the names of a
switched-off feature (`withheldNames` in `public.config.mjs`), naming the public
server, declaring the bearer scheme, overriding the contact address — is a
reviewable transform rather than a hand edit to a generated document.
