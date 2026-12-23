# Releasing pl4m-docs

| Thing | Scheme | Source of truth | Tag |
|---|---|---|---|
| pl4m-docs | No SemVer (continuous). Every production deploy records a dated deploy tag | the deploy job in `.github/workflows/ci.yml` | `deploy-2026-12-22.1` |

No versions, no release PRs; `package.json`'s `version` is unused.

## How a deploy happens

Merge a PR to `main`. The `ci` workflow (`.github/workflows/ci.yml`) builds,
checks, deploys the `pl4m-docs` Worker, verifies the live site, and only if
all of that passed, tags the deployed commit. Details: `docs/deploy.md`.

PR titles must be Conventional Commits (`docs: ...`, `fix(api): ...`,
`feat!: ...`), checked by `.github/workflows/pr-title.yml`, because the
squash-merge commit message is the PR title.

## Deploy tags

`deploy-YYYY-MM-DD.N`: the UTC date of the deploy, and `N` counting that day's
deploys from 1. The tag is annotated and points at the deployed commit
(`$GITHUB_SHA`). `scripts/next-deploy-tag.sh` computes `N` from
`git ls-remote --tags origin`; its tests are `scripts/next-deploy-tag.test.sh`
(run in every CI build).

The tags are the deploy record. The README's "deploys" badge is static and
just links to the tags page: this repo is private, so shields.io cannot read
it to show a live last-deploy badge.

## What is live

```sh
git fetch --tags
git tag --list 'deploy-*' --sort=-creatordate | head
```

The newest tag is the commit serving docs.pl4m.com (deploys done by hand from
a laptop, the fallback in `docs/deploy.md`, are not tagged unless you tag
them). The job summary of each deploy run also shows its tag.

## Redeploy

Actions → `ci` → "Run workflow" on `main` (`workflow_dispatch`), or
`gh workflow run ci.yml --ref main`. Dispatched from any other ref the deploy
job is skipped. A redeploy of the same commit gets the next `N`.

## Rollback

Revert the PR (the "Revert" button on the merged PR, or a PR of `git revert <sha>`) and merge it; that
deploys like any other merge. There is no separate rollback tool.

If "Tag the deploy" fails, the site is deployed but untagged: tag it by hand
(`git tag -a <tag> <sha> -m "Production deploy of <sha>"; git push origin <tag>`).

## One-time manual steps (orchestrator)

- None required. The deploy job requests `contents: write` itself, which works
  under the default read-only token setting. After the first post-merge
  deploy, confirm a `deploy-*` tag appeared; if "Tag the deploy" failed with a
  403, an org/repo policy is capping the token: allow it under Settings →
  Actions → General → Workflow permissions, or remove any tag ruleset that
  blocks `deploy-*` for `github-actions[bot]`.
