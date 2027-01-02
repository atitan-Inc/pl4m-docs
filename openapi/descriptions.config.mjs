/**
 * The guard that keeps internal writing out of the public reference, and the
 * replacements for the descriptions it catches.
 *
 * The write service's contract is generated from the service, and its prose was
 * written for the people who maintain it: it cites internal design documents,
 * names database tables and columns, names infrastructure, and refers to
 * milestones. None of that belongs on docs.pl4m.com, and some of it is the kind
 * of detail a public API caller is specifically not owed.
 *
 * So the rule is mechanical and fails closed:
 *
 *   a description that trips `guards` is REMOVED, unless this file has a
 *   hand-written replacement for it.
 *
 * Nothing is rewritten by regex. A description is either clean as it stands,
 * replaced by prose written here, or absent — which means a contract refresh
 * that adds internal writing silently loses a description rather than silently
 * publishing one. `scripts/openapi-public.mjs` prints every drop and every
 * replacement so the loss is visible in the build log.
 *
 * Summaries are not touched: all 41 of them are already clean, and the guard
 * checks them too, so one that stops being clean fails the build.
 */

/**
 * Each guard is a reason plus the pattern that finds it. Deliberately broad —
 * a false positive costs a hand-written replacement, a false negative puts
 * internal writing on a public site.
 *
 * @type {{ why: string, pattern: RegExp }[]}
 */
export const guards = [
  {
    why: "cites an internal design document",
    pattern: /[\w-]+\.md|\b\d{2}-[a-z-]+\//i,
  },
  {
    why: "names an internal milestone",
    pattern: /\bM\d+[a-z]?\b/,
  },
  {
    why: "names infrastructure or a vendor",
    pattern:
      /\bR2\b|\bSupabase\b|\bPostgres\w*\b|\bservice_role\b|\bCloud ?flare\b|\bCloud Run\b|\bFastAPI\b|\bPydantic\b|\buvicorn\b|\bserve worker\b|\bWorker\b/i,
  },
  {
    why: "names a database object or a storage detail",
    pattern:
      /\bRLS\b|\bmigrations?\b|\btables?\b|\brows?\b|\bcolumns?\b|\btriggers?\b|\bunique index\b|\bdeferred constraint\b|\bresolve_[a-z_]+\(\)|\bcan_read_artifact\(\)|\bpl4m_(?!pat_)[a-z_]+\b|\bdata\/[a-z]+\.[A-Z_]+\b|\b(?:artifacts|versions|owners|owner_members|owner_invites|audit_log|shares|sites|site_access_rules|plan_limits|api_tokens|oauth_tokens|link_tokens)\.[a-z_]+\b/i,
  },
  {
    why: "names an internal host or a local stand-in",
    pattern: /\blocalhost\b|\b127\.0\.0\.1\b|\bworkers\.dev\b|\.internal\b/i,
  },
  {
    why: "names an internal token format",
    pattern: /\bhs1\b|\bhv1\b/,
  },
  {
    why: "names a test or a test file",
    pattern: /\btest_[a-z_]+\b|\bpytest\b|\bvitest\b|\bplaywright\b/i,
  },
  {
    why: "cites internal planning, a ticket or a deploy variable",
    pattern:
      /\b[Oo]rg v2\b|\bS\d{1,2}\b|\bt_[0-9a-f]{8}\b|\binvariant \d+|§|\bFINDING\b|\breview r\d|\bslice \d|\bTeam card\b|\bPL4M_[A-Z_]+|#\d{2,}\b/,
  },
  {
    why: "cites an internal note, script or decision label",
    pattern:
      /\banswers-\d+\b|\bU\d+\b|\bsmoke\.sh\b|\bteam billing v\d+\b|\bmodule header\b|\bcan_read_artifact\b|\bcollab\.[a-z_]+\b|\bUniversal SSL\b|\bwrite service\b/i,
  },
];

/**
 * Replacements, keyed by where the description sits in the document.
 *
 * The key is the path the walker in `scripts/openapi-public.mjs` builds:
 * `/paths/<template>/<method>/description` for an operation,
 * `/components/schemas/<Name>/description` for a schema, and the property's
 * own path for a field. A key that matches nothing fails the build — a stale
 * replacement is as misleading as a missing one.
 *
 * A replacement also applies to a description that trips no guard. That is for
 * generated text that is clean but wrong about what the service does, and it
 * should stay rare.
 *
 * Each value is this repo's own prose. It is a faithful public rendering of
 * what the contract said, with the internals taken out rather than paraphrased
 * around: where the original's point WAS an internal detail, the replacement
 * says less rather than saying something else.
 *
 * @type {Record<string, string>}
 */
export const descriptions = {
  // --- the document itself -----------------------------------------------
  "/info/description": [
    "> **Beta: subject to change.** Endpoints, fields and error codes may change",
    "> without a version bump. The one thing that holds today is the failure",
    "> shape: every error is the same envelope, with a machine-readable `code`.",
    "",
    "Every write to artifacts, versions, shares, sites and tokens goes through",
    "this API. The MCP server, the `pl4m` CLI and the dashboard all call these",
    "endpoints — there are no separate code paths, so anything an agent can do,",
    "a caller here can do.",
    "",
    "Two rules hold everywhere:",
    "",
    "* **The owner comes from your credential, never from the request.**",
    "  `owner_id` is optional wherever it appears, and it is a *choice* among the",
    "  owners your credential already belongs to — checked before it is used.",
    "  Naming one you do not belong to is `FORBIDDEN`, not a way in.",
    "* **Every failure is the same envelope** — `{ok: false, stage?, errors[],",
    "  warnings[]}` — with a machine-readable `code`, so a calling agent can fix",
    "  the problem and retry rather than parse a message.",
    "",
    "Authenticate with `Authorization: Bearer <credential>`. For API callers that",
    "is a personal API token (`pl4m_pat_…`); the dashboard presents a signed-in",
    "session instead. Both resolve to a user and an owner.",
    "",
    "**The MCP server is not described here.** It is mounted at",
    "`https://app.pl4m.com/mcp`, and its tools and their schemas are discovered",
    "over the protocol itself with `tools/list`. Its OAuth 2.1 endpoints are not",
    "here either: RFC 8414, RFC 7591 and RFC 9728 specify those shapes already.",
    "See [Connect your agent](/connect).",
  ].join("\n"),

  "/info/summary": "Publish, version, release and share artifacts on Platform (pl4m.com).",

  // --- operations ---------------------------------------------------------
  "/paths//v1/billing/checkout/post/description":
    "Returns a hosted checkout URL to open at the top level. Asking again for " +
    "the same plan returns the checkout already open; asking for another plan " +
    "ends that one and returns a new one.\n\n" +
    "Refuses with 409 when the account already has an active subscription, by " +
    "our record or by Stripe's: change a plan from the portal instead.",

  "/paths//v1/handles/{handle}/availability/get/description":
    "Whether `handle` could be claimed right now: `available`, else `reason` " +
    "`invalid` (with the `rule` it breaks) or `taken` -- one answer for every " +
    "way a legal name can be unavailable, which this endpoint never tells " +
    "apart. **Advisory**: the claim still decides and can refuse a name that " +
    "was free a moment ago.\n\n" +
    "With `owner_id`, asks as a claim for that owner (`PUT " +
    "/v1/owners/{id}/handle`; owner/admin, `SITE_MANAGE`). Without it, asks as " +
    "a new team you are buying (`POST /v1/owners`), so your own checkout's hold " +
    "on a name is available to you.\n\n" +
    "An API token must send `owner_id` and hold `sites:manage`; without " +
    "`owner_id` it is `FORBIDDEN`. Never cached (`no-store`), and rate-limited " +
    "per person, whatever the credential: 429 `RATE_LIMITED` with `Retry-After`.",

  "/components/schemas/RedirectResponse/description":
    "A URL to send the browser to, at the top level.",

  "/components/schemas/SiteResponse/properties/audience/description":
    "Who can read a personal site, or General's pages on a team's site: " +
    "`public` is anybody on the internet, `org_members` is the team's members. " +
    "It is General's even when `owner_id` named another workspace, whose own " +
    "is `section.audience`. Each route has its own `audience` too.",

  "/components/schemas/OwnerResponse/properties/org_role/description":
    "Your role on the team itself, `owner` or `admin`, or null.",

  "/components/schemas/OwnerResponse/properties/archived_at/description":
    "When the workspace was archived, which makes it read-only. Null when it is live.",

  "/components/schemas/OwnerResponse/properties/may_claim_handle/description":
    "`handle.claim`: whether this account may choose its whole username. That comes with Pro and Team, and the email address must be confirmed. False here is why `PUT /v1/owners/{id}/handle` would answer `QUOTA_EXCEEDED` or `EMAIL_UNVERIFIED`, so a client can offer the right thing instead of provoking the refusal to find out.",

  "/components/schemas/OwnerResponse/properties/may_enable_site/description":
    "Whether this account may mount pages, and whether its site serves. Every person with a confirmed email has a site. A team has one while it is on a paid plan, and keeps its handle after that, so paying again brings the site back at the same address.",

  "/components/schemas/HandleResponse/properties/handle/description":
    "Null until the owner claims one.",

  "/components/schemas/ReservedHandleResponse/description":
    "An old handle of this owner's, still reserved after a change.",

  "/components/schemas/ReservedHandleResponse/properties/expires_at/description":
    "When somebody else may claim it: 90 days after the change. It stops leading " +
    "to this owner's current handle earlier, 30 days after the change.",

  "/paths//v1/owners/{owner_id}/handle/put/summary":
    "Claim an owner's handle",

  "/paths//v1/publish/post/description":
    "What `publish_artifact` and `pl4m publish` call. One request creates the " +
    "artifact if it does not exist, uploads the bytes, builds them if they need " +
    "building, and, on a Free owner or with `release: true`, makes " +
    "the new version live. On Pro and Team a publish is a draft until it is " +
    "released. Returns `{ok, artifact_id, version, url, warnings}`.",

  "/paths//v1/artifacts/{artifact_id}/delete/description":
    "Deletes the artifact and clears its live pointer. It stops being readable " +
    "immediately; its stored bytes are removed afterwards. A `member` may only " +
    "delete an artifact they created; an `owner` or `admin` may delete any of " +
    "the owner's.",

  "/paths//v1/artifacts/{artifact_id}/release/post/description":
    "Makes a version live. A version that is not `ready`, or that belongs to " +
    "another artifact, is refused. Viewers see the change within about ten " +
    "seconds. Available on both plans: the plan decides whether a *publish* " +
    "creates a draft, not who may move the live pointer.",

  "/paths//v1/artifacts/{artifact_id}/rollback/post/description":
    "With no `to_version_id`, rolls back one step: the newest `ready` version " +
    "below the current live one. Free owners keep the live version plus one " +
    "previous, so exactly one step is available to them; Pro and Team keep full " +
    "history. Every kept version counts against the account's storage.",

  "/paths//v1/owners/{owner_id}/handle/put/description":
    "Claims the owner's handle -- its site address, " +
    "`https://<handle>.pl4m.site/`. **This never changes a handle**: a `PUT` " +
    "naming the handle the owner already has changes nothing and returns the " +
    "state, and any other handle is `HANDLE_IMMUTABLE` (409). To change it, a " +
    "person does so in Settings, once every 30 days. A name somebody else " +
    "holds or that is reserved is `CONFLICT`.\n\n" +
    "Only an owner or admin may claim one, and a credential needs " +
    "`sites:manage`, which no default connection has. A whole name needs " +
    "`handle.claim` (Pro or Team, and a confirmed email).",

  "/paths//v1/artifacts/{artifact_id}/link-tokens/{link_token_id}/delete/description":
    "Marks a pre-retirement link token revoked. This no longer controls access: " +
    "an old `/l/` link forwards to `/a/<code>` and follows the artifact's " +
    "general access, so revoking the token changes nothing a visitor can see — " +
    "setting the artifact to Restricted is what actually cuts it off.",

  "/paths//v1/artifacts/{artifact_id}/shares/{share_id}/delete/description":
    "Removes a share with a person, an owner or a pending invite. The " +
    "audit log keeps the record of the grant and its removal, and removing the " +
    "share is what lets the same person be invited again.\n\n" +
    "The **Anyone with the link** entry that the list shows cannot be removed " +
    "here: its id answers `NOT_FOUND`. To turn the link off, set general " +
    "access to Restricted with `PUT /v1/artifacts/{artifact_id}/general-access`.",

  "/paths//v1/artifacts/{artifact_id}/shares/{share_id}/patch/description":
    "Changes the role, and nothing else. Who a share names never changes: to " +
    "share with somebody else, remove this share and create another. Every role " +
    "can read, so this never changes whether the person can open the artifact, " +
    "only what they can do there.\n\n" +
    "The **Anyone with the link** entry that the list shows cannot be changed " +
    "here: its id answers `NOT_FOUND`. To change what the link allows, use " +
    "`PUT /v1/artifacts/{artifact_id}/general-access`.",

  "/paths//v1/audit/get/description":
    "Append-only: nothing can edit or remove an entry once it is written. " +
    "Restricted to `owner` and `admin` — it records who shared what with whom " +
    "across the whole owner, so it follows member management rather than the " +
    "right to read artifacts.",

  "/paths//v1/quota/get/description":
    "Usage is measured by this service from the sizes it recorded, never by " +
    "listing stored files: a listing is eventually consistent and would disagree " +
    "with what the service believes it is holding.",

  "/paths//v1/tokens/post/description":
    "Scoped, revocable, optionally expiring, stored hashed and **shown once**. " +
    "The token resolves to a user and an owner; `owner_id` chooses which of your " +
    "owners, and is checked against your memberships first.\n\n" +
    "**A token cannot mint another token**, and that is not a scope anyone can " +
    "hold: a credential that could issue credentials would make revocation " +
    "meaningless, because the revoked token's offspring would outlive it.",

  "/paths//v1/sites/routes/get/description":
    "Every path the site answers at, the redirects a move left behind, and the " +
    "site itself. One call and not three, because they are one answer: a list of " +
    "routes without the redirects does not say which paths are already taken, " +
    "and without the site it has no host to build a link against. Not paginated.",

  "/paths//v1/sites/routes/{route_id}/delete/description":
    "Takes an artifact off the site. The artifact itself is untouched — it " +
    "belongs to the owner either way, and un-mounting only removes the thing " +
    "that made it readable at that path.\n\n" +
    "**Un-mounting somebody else's section is a takedown, and is recorded as " +
    "one.** An `owner` or `admin` may take down any route, including one inside " +
    "a member's `/u/<handle>/`.",

  "/paths//v1/sites/routes/{route_id}/move/post/description":
    "Changes where a route answers. Moving a path leaves a **301** from the old " +
    "path to the new one; `leave_redirect: false` declines it, for when nobody " +
    "has the old link. The default is `true`, because usually somebody does.\n\n" +
    "**Both ends are authorised, against the person moving it** — the new path " +
    "because that is where the content lands, and the old path because moving " +
    "something out of a section is a change to that section.",

  "/paths//v1/sites/index/put/description":
    "Moves the built-in index, chooses what it lists, or switches it off. A " +
    "route always wins over the index, so an index at `/` with an artifact " +
    "mounted at `/` is a legal state and this does not refuse it.\n\n" +
    "Omitting `artifact_ids` means **every mounted artifact, in path order**; an " +
    "explicit list means exactly those, in that order. An empty list is a " +
    "`VALIDATION_ERROR`. To show nothing, set `enabled: false`.\n\n" +
    "`PUT` and not `PATCH` because it is a full replacement.",

  "/paths//v1/sites/patch/description":
    "The title and description a mounted artifact that sets neither inherits, " +
    "and the site-wide toolbar switch. `owner` and `admin` only, alongside the " +
    "index and the redirects: these are properties of the site's pages rather " +
    "than of one person's artifact.\n\n" +
    "The two text fields are a **full replacement** — omitting one clears it. " +
    "Two optional fields that each meant \"leave this alone\" could not express " +
    "\"remove the description\", and `null` cannot mean both.",

  "/paths//v1/sites/redirects/{redirect_id}/delete/description":
    "Stops an old path redirecting. `owner` and `admin` only: a redirect is a " +
    "promise to everybody still holding an old link, and breaking one is not a " +
    "member's call even when the path it points at is inside their section.",

  "/paths//v1/artifacts/get/description":
    "One page of an owner's artifacts. Ties are broken by `id`, so paging never " +
    "skips or repeats one.\n\n" +
    "`folder_id` narrows to one folder, or to `root` — the artifacts filed in no " +
    "folder. Leave it out for every folder, flattened. `author` narrows to what " +
    "one user created. `tag` narrows to artifacts carrying every named tag.\n\n" +
    "`page.next_cursor` continues this listing only: it carries its sort and " +
    "order, and presenting it with a different `sort` or `order` is " +
    "`VALIDATION_ERROR`. Filters are not in the cursor; keep them the same while " +
    "paging.",

  "/paths//v1/artifacts/{artifact_id}/patch/description":
    "Renames an artifact, or moves it: `folder_id` moves it into a folder, and " +
    "`null` takes it out of one. **A move changes who can read it, " +
    "immediately**, because a folder's sharing applies to whatever is inside it " +
    "now. So a move into a folder that is shared with anybody requires " +
    "`folder_sharing` — `inherit` or `keep_private` — and is `CHOICE_REQUIRED` " +
    "without it: there is no default for who can read something. On Free " +
    "nothing is asked: a move that would let anyone new open the artifact lands " +
    "it `keep_private`, and an explicit `inherit` is refused; a move that adds " +
    "nobody keeps its setting, and `inherit` is allowed. " +
    "`folder_sharing` sent without a move flips the setting in place. A rename " +
    "and a move in one request happen together or not at all.",

  "/paths//v1/artifacts/{artifact_id}/tags/patch/description":
    "By name, ignoring case. `add` attaches each name and **creates a tag the " +
    "workspace does not have yet** (in `gray`, within the workspace's tag " +
    "limit); `remove` detaches and ignores a name the artifact does not carry; " +
    "`replace` sets the whole list and cannot be combined with the other two. " +
    "All or nothing, and recorded in the audit log. At most 20 tags on one " +
    "artifact.",

  "/paths//v1/artifacts/{artifact_id}/versions/{version_id}/archive/get/description":
    "The bytes this version serves, packed as one zip. The same access rule as " +
    "`/download`: the live version for anyone who can read the artifact, any " +
    "ready version for the owning account.",

  "/paths//v1/folders/{folder_id}/delete/description":
    "Only an **empty** folder: no subfolders and no artifacts, or " +
    "`INVALID_STATE` saying what is in it. Its own shares go with it, and the " +
    "audit log records which.",

  "/paths//v1/folders/{folder_id}/patch/description":
    "Renames or moves a folder. **A move changes who can read everything beneath " +
    "the folder, immediately.** So moving into a parent that is shared with " +
    "anybody requires `folder_sharing` — `inherit` or `keep_private` — and is " +
    "`CHOICE_REQUIRED` without it: Platform (pl4m.com) never chooses who can " +
    "read something. " +
    "On Free nothing is asked: a move that would let anyone new open what is " +
    "beneath the folder lands it `keep_private`, and an explicit `inherit` is " +
    "refused; a move that adds nobody keeps its setting, and `inherit` is " +
    "allowed. " +
    "`folder_sharing` sent without a move flips the setting in place.",

  "/paths//v1/folders/{folder_id}/shares/post/description":
    "Grant a read on everything the folder reaches to one person, owner or " +
    "address. Named people only: a folder is never \"Anyone with the link\". " +
    "It reaches every artifact that follows the folder's sharing, except those " +
    "that opted out.\n\n" +
    "Creating a folder share needs Pro or Team, and is refused on " +
    "Free with `QUOTA_EXCEEDED`. Folder shares made earlier keep working after " +
    "a move to Free, and can still be removed.",

  "/paths//v1/owners/{owner_id}/delete/description":
    "**Owner role only.** An admin or member gets `FORBIDDEN`, and a credential " +
    "with no membership of the owner gets the same `FORBIDDEN` as one naming an " +
    "owner that does not exist.\n\n" +
    "Deletes a team workspace with its artifacts, versions, shares, site, " +
    "members and invites, all at once. Irreversible.\n\n" +
    "Refused with `INVALID_STATE`, deleting nothing, when:\n\n" +
    "- the owner is a **personal** workspace — that is the account itself;\n" +
    "- a subscription has **not ended**, or the workspace has a billing record " +
    "at all;\n" +
    "- the site still has **custom domains**, in any state.\n\n" +
    "The handle it has when it is deleted is never given out again. Recorded in " +
    "the audit log, and that record outlives the workspace.",

  "/paths//v1/owners/{owner_id}/patch/description":
    "Renames a workspace or changes its logo. **Who may depends on what it " +
    "names.** A team or a personal workspace: its owner only. A workspace " +
    "inside a team: that workspace's own owners and admins, which includes the " +
    "team's owners and admins. A credential " +
    "with no membership of the owner gets the same `FORBIDDEN` as one naming an " +
    "owner that does not exist, so an id cannot be probed.\n\n" +
    "A partial update: an absent field is untouched, `null` clears it, and a " +
    "body naming no field is `VALIDATION_ERROR`. Applies to a personal " +
    "workspace too — its single member is always `owner`. Each change is " +
    "recorded in the audit log; setting a field to the value it already has " +
    "changes nothing.",

  "/paths//v1/search/get/description":
    "Artifacts, and the workspaces themselves, across every workspace the caller " +
    "belongs to — grouped by workspace — plus artifacts other people shared with " +
    "them, as their own `shared` group.\n\n" +
    "`q` matches an artifact's title and slug, the names of the tags it carries, " +
    "and a workspace's name and handle — ignoring case, and literally: `%` and " +
    "`_` match themselves. Shared artifacts are matched by title and slug only. " +
    "Results whose title or slug starts with `q` come first. An empty `q` " +
    "returns empty groups.\n\n" +
    "`limit` bounds each group on its own. There is no cursor: narrow `q` to see " +
    "more.\n\n" +
    "**A credential pinned to one owner searches that owner only** — a personal " +
    "API token acts as the owner it was issued for, so `workspaces` holds at " +
    "most that one group and `shared` is always empty.",

  "/paths//v1/owners/{owner_id}/members/post/description":
    "Add a member by user id, or invite an address.\n\n" +
    "**By email always creates an invite**, whether or not the address has an " +
    "account, and the response is the same shape either way. That is " +
    "deliberate: a response that differed would let anyone who can create an " +
    "org test which addresses have Platform accounts, and adding somebody to an " +
    "org without their agreement is not a neutral act — the org's members can " +
    "then see their address, and a `member` can publish under the org's name.\n\n" +
    "**By user id adds directly, and only somebody who is already in the " +
    "team, to one of its workspaces.** Anyone else is invited by email. An id " +
    "that is on no roster here is refused with `409 INVALID_STATE`, the same " +
    "answer for an account and for an id that is nobody's.",

  "/paths//v1/sites/folder-mounts/post/description":
    "Publishes a folder to a site path: one route per included artifact, at " +
    "`<path_prefix><subfolder slugs>/<artifact slug>/`, and the decisions about " +
    "which items to include.\n\n" +
    "**This makes every published item readable by the audience of that part of " +
    "the site** — where that is `public`, anybody on the internet — whatever the folder's own sharing " +
    "says. A folder's shares do not apply on the site.",

  "/paths//v1/sites/link-check/post/description":
    "Reads every mounted page inside Platform (pl4m.com) — nothing is fetched from " +
    "the internet — and reports, per page with the file and line: internal " +
    "links that will 404 (`BROKEN_LINK`), images, scripts and stylesheets " +
    "missing from the archive (`MISSING_ASSET`), `#id` anchors with no such " +
    "element (`MISSING_ANCHOR`), links to an artifact's own address that should " +
    "be a site path (`CODE_HOST_LINK`), and such links to an artifact a visitor " +
    "cannot open (`PRIVATE_LINK`).\n\n" +
    "`pending` checks local, unpublished files as if they were mounted — nothing " +
    "is published or mounted.\n\n" +
    "**Metered**: each check spends one of the workspace's hourly link checks; " +
    "over the limit is `RATE_LIMITED` with `Retry-After`.",

  "/paths//v1/sites/publicity/put/description":
    "Who can read one part of a team's site. `owner_id` says which part:\n\n" +
    "- **The team** sets the pages of General, the team's own workspace. An " +
    "owner or admin may, and a token needs `sites:manage`, or `sites:write` if " +
    "it was made before version 1.2.\n" +
    "- **Another workspace** sets that workspace's section, `/<workspace>/`. " +
    "Only an owner or admin of the team may, signed in: a token is refused.\n\n" +
    "Setting one never changes the other. A page under `/u/` that belongs to " +
    "another workspace is public only when both are.\n\n" +
    "`public`: anybody may read the pages. `org_members`: only the members of " +
    "the team, or of that workspace for a section. Each part starts " +
    "`org_members`. A personal site " +
    "is always public, so asking for `org_members` there is `INVALID_STATE`. A " +
    "change reaches visitors within about ten seconds, and is recorded in the " +
    "audit log; setting the current value changes nothing.",

  "/paths//v1/sites/routes/plan/post/description":
    "The same checks `POST /v1/sites/routes` runs, plus what only the site's " +
    "current routes can say: is the path taken, does it take part of another route's " +
    "tree, is a redirect or the index replaced, would it make anything public — " +
    "and which links in the site's other pages would stop working. Nothing on " +
    "the site changes and nothing is recorded in the audit log. Its link scan " +
    "counts against the hourly link checks; when those are used up, the plan " +
    "still answers, without broken links, and says so.",

  // --- schemas ------------------------------------------------------------
  "/components/schemas/ApiTokenResponse/description":
    "A personal API token, without the secret. The token itself is returned once, " +
    "when it is created, and never again.",

  "/components/schemas/ApiTokenScope/description":
    "The scopes a personal API token may carry. A token is refused at the one " +
    "operation its scopes do not cover, with an envelope saying which scope was " +
    "missing.",

  "/components/schemas/ArtifactAccess/description":
    "How a caller reached an artifact they may read: as a `member` of its owner, " +
    "through a share naming them (`user_share`), or through a share naming an " +
    "owner they belong to (`org_share`). Worked out per request, not stored.",

  "/components/schemas/ArtifactKind/description":
    "What was published: a single HTML file (`html`), a single JSX or TSX " +
    "component (`jsx`), or a prebuilt directory (`vite`).",

  "/components/schemas/ArtifactResponse/properties/url/description":
    "Canonical URL of the live version, `https://app.pl4m.com/a/<code>` — the " +
    "one link. Private by default: opening it follows the artifact's general " +
    "access, so it needs a viewer token or a share.",

  "/components/schemas/AuditAction/description":
    "Everything worth a durable record.",

  "/components/schemas/AuditLogEntry/description": "One audit entry.",

  "/components/schemas/AuditLogEntry/properties/actor_credential/description":
    "Which kind of credential the actor presented. Null only on an entry with no " +
    "actor, such as one written by scheduled cleanup.",

  "/components/schemas/AuditLogEntry/properties/actor_token_id/description":
    "Set when the actor authenticated with a credential rather than a signed-in " +
    "session. `actor_credential` says which kind it was.",

  "/components/schemas/ClaimHandleRequest/description":
    "Claim an owner's handle. Lowercase letters, digits and hyphens; at " +
    "most 32 characters; never a reserved label; and never the shape of an " +
    "artifact code, because handles and codes share one namespace of hostnames. " +
    "A handle that breaks a rule is a `VALIDATION_ERROR` naming which.",

  "/components/schemas/ConfigureSiteIndexRequest/properties/enabled/description":
    "A built-in index answers at `/` by default. The owner can switch it off.",

  "/components/schemas/SiteIndexConfig/properties/enabled/description":
    "A built-in index answers at `/` by default. The owner can switch it off.",

  "/components/schemas/UpdateArtifactRequest/properties/folder_sharing/description":
    "Whether this item follows the sharing of the folder it is (or is being " +
    "moved) in. `inherit` — the folder's people can read it; `keep_private` — " +
    "only the people it is shared with directly. **Required whenever the " +
    "destination folder is shared with anybody** (`CHOICE_REQUIRED` " +
    "otherwise: there is no default for who can read something), except on " +
    "Free, where nothing is asked: a move that would let anyone new open the " +
    "item lands it `keep_private` and an explicit `inherit` is refused, while a " +
    "move that adds nobody keeps its setting and allows `inherit`. Sent without " +
    "a move, it flips the setting in place.",

  "/components/schemas/UpdateFolderRequest/properties/folder_sharing/description":
    "Whether this item follows the sharing of the folder it is (or is being " +
    "moved) in. `inherit` — the folder's people can read it; `keep_private` — " +
    "only the people it is shared with directly. **Required whenever the " +
    "destination folder is shared with anybody** (`CHOICE_REQUIRED` " +
    "otherwise: there is no default for who can read something), except on " +
    "Free, where nothing is asked: a move that would let anyone new open the " +
    "item lands it `keep_private` and an explicit `inherit` is refused, while a " +
    "move that adds nobody keeps its setting and allows `inherit`. Sent without " +
    "a move, it flips the setting in place.",

  "/components/schemas/CreateShareRequest/description":
    "Grant read access to exactly one target. Sharing with specific people " +
    "needs Pro or Team: on Free a new share is refused with " +
    "`QUOTA_EXCEEDED` (HTTP 402), while " +
    "existing shares keep working and can still be removed. By email is the " +
    "usual call: an " +
    "address that already belongs to a confirmed account is resolved to that " +
    "person and shared directly, while an unknown or unconfirmed one becomes a " +
    "**pending invite**. That is not an error, and it grants nothing until it is " +
    "claimed on a first sign-in with that address verified.\n\n" +
    "`owner_id` is accepted but is only an assertion — an artifact already " +
    "determines its own owner, so there is nothing for this field to select. It " +
    "is here so an agent that passes it everywhere is not told it is " +
    "unexpected. A value that disagrees with the artifact's owner is `FORBIDDEN`.",

  "/components/schemas/ErrorCode/description":
    "Every code this API and the MCP server can emit.",

  "/components/schemas/HandleResponse/properties/url/description":
    "The site's canonical URL, `https://<handle>.pl4m.site/`. Null without a " +
    "handle.",

  "/components/schemas/SiteResponse/properties/url/description":
    "The site's canonical URL, `https://<handle>.pl4m.site/`. Null until a " +
    "handle is claimed. Always the platform address: `address` is the one to " +
    "give people.",

  "/components/schemas/SiteResponse/properties/custom_host/description":
    "The site's primary custom hostname while it is serving, whoever may read " +
    "the site. Null without one, and while it is being set up, has failed, was " +
    "removed or the plan no longer allows it.",

  "/components/schemas/InviteMemberRequest/description":
    "Invite someone to an owner, by user id or by email. By user id only for " +
    "somebody already in the team, to one of its workspaces (anyone else gets " +
    "`409 INVALID_STATE`); by email otherwise, which creates a pending invite " +
    "that grants nothing until it is claimed on their next sign-in with that " +
    "address verified.",

  "/components/schemas/InviteMemberRequest/properties/role/description":
    "No default: a role is always an explicit decision. An `admin` may not grant " +
    "`owner`.",

  "/components/schemas/LinkTokenResponse/description":
    "A pre-retirement link token on an artifact, without the token itself. " +
    "Nothing in the current API creates one: the record describes a link that " +
    "existed before link tokens were retired.",

  "/components/schemas/MountRouteRequest/description":
    "Mount an artifact at a path on the site. **This is the one call that " +
    "creates a public address**: on a personal site the path is readable by " +
    "anyone, with no credential; on an org site, by every member. The artifact " +
    "must belong to the site's owner.",

  "/components/schemas/MoveRouteRequest/description":
    "Move a route, leaving a 301 behind.",

  "/components/schemas/OwnerKind/description":
    "Whether an owner is a person (`user`) or an org (`org`).",

  "/components/schemas/OwnerRole/description": "A member's role in an owner.",

  "/components/schemas/PublishResponse/description":
    "A successful publish, release or rollback. `version` is the human-facing " +
    "sequence number; `version_id` is the opaque id used in URLs and in later " +
    "API calls.",

  "/components/schemas/PublishResponse/properties/code/description":
    "The artifact's short code: the content-host label its raw bytes are " +
    "served under, not a live URL on its own. Permanent and immutable, and not " +
    "a credential — every request is still authorised. It sits next to `url` " +
    "so a caller that needs the label does not have to take a URL apart to get " +
    "it.",

  "/components/schemas/PublishResponse/properties/draft_host/description":
    "The draft host label for this version. Always present, because a released " +
    "version still has a draft host — that is how an owner previews exactly " +
    "those bytes after the live pointer has moved on.",

  "/components/schemas/VersionResponse/properties/draft_host/description":
    "The draft host label for this version. Absent while the version is " +
    "`pending`: there are no bytes behind it yet.",

  "/components/schemas/QuotaUsage/properties/stored_bytes/description":
    "Total size of the owner's ready versions.",

  "/components/schemas/ShareResponse/description":
    "A share. All three target fields are optional and exactly one is set. A " +
    "share that began as an email invite and was claimed has `grantee_user_id` " +
    "set, `grantee_email` null and `claimed_at` stamped.",

  "/components/schemas/SiteAudience/description":
    "Who may read a page or a part of a site: `public` is anybody on the " +
    "internet, `org_members` is members only.",

  "/components/schemas/SiteRouteListResponse/description":
    "Everything routed on a site, plus the index and the redirects a move left " +
    "behind. One response rather than three calls, because they are one answer — " +
    "and because three calls would be three chances to render a list of routes " +
    "that disagrees with itself.",

  "/components/schemas/UpdateSiteRequest/description":
    "The site-level title and description, and the site's toolbar switch. There " +
    "is no `audience` field. To make a part of a team's site public or members-only, " +
    "use `PUT /v1/sites/publicity`. The two text fields are a full replacement: " +
    "omitting one clears it.",

  "/components/schemas/VersionResponse/description": "One version of an artifact.",

  "/components/schemas/ArtifactResponse/properties/code/description":
    "The artifact's content-host label, the hostname its raw bytes are served " +
    "under. Immutable, unique, and **not a secret** — every request to it is " +
    "still authorised, so a guessed code buys a 403. It stands in for the " +
    "artifact's id in the host.",

  "/components/schemas/CreateArtifactRequest/properties/slug/description":
    "Unique per owner. A path on your site can be mapped to it.",

  "/components/schemas/UpdateMemberRoleRequest/description":
    "Change a member's role. An org must always keep at least one `owner`, so " +
    "demoting the last one is refused.",

  "/components/schemas/VersionStatus/description":
    "A version is `pending` while its bytes are on their way and `ready` once " +
    "they have been validated and stored. Only a `ready` version can be released.",

  // --- refreshed for v1.2.0: what the contract says with ticket numbers,
  // milestones and deploy variables taken out. ----------------------------
  "/paths//v1/artifacts/{artifact_id}/transfer/post/description":
    "Moves it from **Personal into a team**, by its owner, who must be able to add work in the team, or **between two workspaces of the same team**, by someone who can add work in both and could delete it where it is. Nothing moves out of a team. `dry_run: true` answers with what would change and changes nothing. The link (`/a/<code>`) stays the same. Moving something out of Personal needs a signed-in session, not a key, and afterwards a key connected to Personal can no longer update it. A key connected to the team can move work between that team's workspaces, wherever the person it belongs to could.",
  "/paths//v1/folders/{folder_id}/transfer/post/description":
    "Moves it from **Personal into a team**, by its owner, who must be able to add work in the team, or **between two workspaces of the same team**, by someone who can add work in both and could delete it where it is. Nothing moves out of a team. `dry_run: true` answers with what would change and changes nothing. The link (`/a/<code>`) stays the same. Moving something out of Personal needs a signed-in session, not a key, and afterwards a key connected to Personal can no longer update it. A key connected to the team can move work between that team's workspaces, wherever the person it belongs to could. A folder moves with everything in it, at most 500 items.",
  "/paths//v1/artifacts/{artifact_id}/scope/post/description":
    "`scope: workspace` is **Share with team**: your draft moves into the workspace, at its top level or in `folder_id`. When that folder is shared, `folder_sharing` is needed (`CHOICE_REQUIRED` otherwise). `scope: private` is **Move to my drafts**: only for an artifact you created, on a team, and never while it is on the site (`SITE_MOUNTED`) or shared with a workspace. It needs drafts to be switched on (`PRIVATE_DRAFTS_DISABLED`). Somebody else's draft is `NOT_FOUND`, whatever your role.",
  "/paths//v1/folders/{folder_id}/scope/post/description":
    "`scope: workspace` is **Share with team**: your draft folder and everything in it move into the workspace, at its top level or in `folder_id`. `scope: private` is **Move to my drafts**: only for a folder whose every item you created, never a member's own folder, and never while anything in it is on the site (`SITE_MOUNTED`). It needs drafts to be switched on (`PRIVATE_DRAFTS_DISABLED`).",
  "/paths//v1/artifacts/get/parameters[9]/description":
    "`drafts`: only your drafts. `workspace`: only what the whole workspace sees. `all` (the default): both. Somebody else's drafts are never listed.",
  "/paths//v1/artifacts/get/parameters[9]/schema/description":
    "`drafts`: only your drafts. `workspace`: only what the whole workspace sees. `all` (the default): both. Somebody else's drafts are never listed.",
  "/paths//v1/folders/get/parameters[4]/description":
    "With `parent_id` only. `drafts`: only your drafts. `workspace`: only what the whole workspace sees. `all` (the default): both. Somebody else's drafts are never listed.",
  "/paths//v1/folders/get/parameters[4]/schema/description":
    "With `parent_id` only. `drafts`: only your drafts. `workspace`: only what the whole workspace sees. `all` (the default): both. Somebody else's drafts are never listed.",
  "/paths//v1/owners/get/description":
    "Personal first, then teams. `is_primary` marks the default. An API token or a connected app sees only the owners it can act as.",
  "/paths//v1/owners/{owner_id}/members/{user_id}/patch/description":
    "**Deprecated.** Use `PUT /v1/owners/{owner_id}/members/{user_id}/role`, which sets the one team role. This sets the workspace role alone.",
  "/paths//v1/owners/{owner_id}/org-roles/get/description":
    "**Deprecated.** Use `PUT /v1/owners/{owner_id}/members/{user_id}/role` to set the one team role. Lists who is an `owner` or `admin` of the team.",
  "/paths//v1/owners/{owner_id}/org-roles/{user_id}/put/description":
    "**Deprecated.** Use `PUT /v1/owners/{owner_id}/members/{user_id}/role`. Team owners only. The person must already be a member of the team.",
  "/paths//v1/owners/{owner_id}/org-roles/{user_id}/delete/description":
    "**Deprecated.** Use `PUT /v1/owners/{owner_id}/members/{user_id}/role`. Removing somebody else's role is for team owners; you can step down from your own. The last team owner cannot go (`INVALID_STATE`).",
  "/paths//v1/sites/routes/post/description":
    "Puts an artifact on the site at `path`, readable by whoever the audience of that part of the site lets in. Where that is `public`, it is anybody on the internet, with no credential. The artifact's own address keeps its own access.",
  "/paths//v1/sites/sections/get/description":
    "The parts of a team's site that belong to workspaces other than General, the team's own, as far as you may see them. Each has its own `audience`. `root_audience` is who can read General's pages.",
  "/components/schemas/SiteSectionListResponse/description":
    "Who can read General's pages, and the sections the caller may see.",
  "/components/schemas/SiteManifestAccessRule/description":
    "Who can read one part of the site. On a team's site the rule at `/` is General's, and each section you may see has its own.",
  "/components/schemas/SiteManifestRoute/properties/audience/description":
    "Who can read this page at this path.",
  "/components/schemas/SiteRouteResponse/properties/audience/description":
    "Who can read this page at this path.",
  "/components/schemas/SiteResponse/properties/section/description":
    "Set when `owner_id` named a workspace other than the team's own. Null otherwise.",
  "/components/schemas/SitePlanExposure/properties/makes_public/description":
    "True if this would let anyone on the internet read something they cannot read now.",
  "/paths//v1/sites/folder-mounts/preview/get/description":
    "What publishing this folder at this path would do. Writes nothing. Lists every item in the folder with the path it would get, whether it is included by default, and the reason when it cannot publish.",
  "/components/schemas/ArtifactResponse/properties/visibility/description":
    "`private`: a draft only its creator can open. `workspace`: every member can open it. Null for somebody it was only shared with.",
  "/components/schemas/FolderResponse/properties/visibility/description":
    "`private`: one of your draft folders, which nobody else sees. `workspace`: an ordinary folder.",
  "/components/schemas/SearchArtifactResult/properties/visibility/description":
    "`private` when the result is in your Drafts on a team, `workspace` otherwise. Somebody else's drafts are never results.",
  "/components/schemas/PublishResponse/properties/visibility/description":
    "Where the artifact is: `private` is your Drafts on a team, which only you can open; `workspace` is every member. Null on a rollback.",
  "/components/schemas/PublishResponse/properties/owner_id/description":
    "The owner the artifact is in.",
  "/components/schemas/OwnerResponse/properties/is_primary/description":
    "Whether this is the workspace a request with no `owner_id` acts as, and the one new keys default to: your chosen primary, else your personal workspace, else your only one.",
  "/components/schemas/OwnerResponse/properties/drafts_count/description":
    "How many artifacts are in your own Drafts on this team. Null for an owner with no Drafts, such as a personal workspace.",
  "/components/schemas/OwnerResponse/properties/joined_as_viewer_since/description":
    "Set when you accepted an invite to publish on this team while its publisher places were filled, so you joined as a viewer, and nobody has raised your role since.",
  "/components/schemas/InviteMemberRequest/properties/org_role/description":
    "`admin` invites the address as a team admin, by email only, with `role` `member`. Only a team owner may send one. If the inviter is no longer a team owner when it is accepted, the person joins as a member.",
  "/components/schemas/MemberResponse/properties/org_role/description":
    "The person's team role, `owner` or `admin`, or null. Always null on a personal owner.",
  "/components/schemas/MemberResponse/properties/team_role/description":
    "The person's one role: the team role if there is one, else the workspace role. `PUT /v1/owners/{owner_id}/members/{user_id}/role` sets it.",
  "/components/schemas/ReactivatedMemberResponse/properties/open_invites/description":
    "How many open invites removing this person would cancel, of those you may read. Null when you may not read invites here.",
  "/components/schemas/ReactivatedMemberResponse/properties/org_role/description":
    "The person's team role, `owner` or `admin`, or null.",
  "/components/schemas/ReactivatedMemberResponse/properties/team_role/description":
    "The person's one role: the team role if there is one, else the workspace role. `viewer` if you sent `as_viewer`.",
  "/components/schemas/OwnerInviteResponse/properties/org_role/description":
    "`admin` for an invite as a team admin.",
  "/components/schemas/OwnerInviteResponse/properties/claimed_role/description":
    "What accepting the invite granted. `viewer` beside a bigger `role` means the team's publisher places were filled at the time.",
  "/components/schemas/MemberListResponse/properties/publishers/description":
    "The team's publisher places. Null on a personal owner.",
  "/components/schemas/PublishersSummary/description":
    "The team's publisher places: how many are used, the limit, and pending invites.",
  "/components/schemas/PlanMountRequest/properties/artifact_id/description":
    "The artifact to mount. Omit it to plan for a page that does not exist yet: the plan then runs every check that is not about the artifact.",
  "/components/schemas/CredentialInfo/description":
    "The credential this request was made with, so a script can check what it may do before it writes.",
  "/components/schemas/ProfileResponse/properties/credential/description":
    "The credential this request was made with: its kind, scopes, expiry and workspace. Readable with any scope.",
  "/components/schemas/SiteManifestHostname/properties/stage/description":
    "Where setup is.",
  "/components/schemas/SiteWaitingPath/description":
    "A page a published folder would put on the site, that is waiting for somebody who may publish at that path to approve it.",
  "/components/schemas/FolderMountResultResponse/description":
    "What publishing or reconfiguring a folder did. `skipped` lists the items that were left out, each with its reason.",
  "/components/schemas/CreateFolderMountRequest/description":
    "Publish a folder at `path_prefix` on its owner's site.",
  "/components/schemas/QuotaUsage/properties/private_drafts/description":
    "How much of a team's usage is its members' drafts, as totals only, for its owners and admins. Null otherwise.",
  "/components/schemas/ArtifactResponse/properties/requested_owner_id/description":
    "Set only when the artifact landed somewhere other than the owner the request named: the owner it named.",
  "/components/schemas/PublishResponse/properties/requested_owner_id/description":
    "Set only when the artifact landed somewhere other than the owner the request named: the owner it named.",
  "/components/schemas/UnsubscribeResponse/description":
    "What the unsubscribe endpoint confirms. The address is not echoed back.",
  "/components/schemas/WorkspaceUsage/description":
    "One workspace's share of its team's usage.",
  "/components/schemas/OwnerChoice/description":
    "One owner an `OWNER_REQUIRED` caller may name.",
  // --- refreshed for v1.2.2 -----------------------------------------------
  "/components/schemas/FolderMountPreviewItem/properties/link_protected/description":
    "Whether the page's own link asks for a password or for sign-in. That does not apply on the site, which follows its own rule. False for a folder.",
  "/components/schemas/SitePlanResponse/properties/link_protected/description":
    "Whether the page's own link asks for a password or for sign-in. That does not apply on the site, which follows its own rule, `audience`.",
  "/components/schemas/SiteRouteResponse/properties/link_protected/description":
    "Whether the page's own link asks for a password or for sign-in. That does not apply on the site, which follows its own rule, `audience`.",
  "/components/schemas/SiteWaitingPath/properties/link_protected/description":
    "Whether the page's own link asks for a password or for sign-in. That does not apply on the site, which follows its own rule, `audience`.",
  // The contract explains `no_mailbox` by naming an internal test account.
  "/components/schemas/ShareResponse/properties/notify_reason/description":
    "Why no email was sent, when `notified` is false. Each value is a different thing to do about it: `not_a_person` (an org target -- share with people or addresses instead), `self_share`, `unsubscribed`, `bounced`, `complained`, `no_mailbox` (an address that receives no mail), `rate_limited` (the account's `share.notify_emails_per_hour`, which a team's workspaces share), `already_notified` (they have already been told) and `send_failed` (the provider refused it; nothing is retried automatically). Null together with `notified: false` means no notification is recorded at all.",
  // --- refreshed for v1.2.3 -----------------------------------------------
  "/components/schemas/InviteEmailDelivery/description":
    "What happened to the email about one invite. It never says whether the address has an account, or why an address gets no mail from Platform (pl4m.com).",
  "/components/schemas/OwnerInviteResponse/properties/email_delivery/description":
    "What happened to the email about this invite. Null when that could not be read, which says nothing about the invite itself.",
  // --- internal notes that leaked into the public reference (issue #22) ---
  "/components/schemas/AbuseReportRequest/properties/turnstile_token/description":
    "A Turnstile token. Required when Turnstile is configured for the deployment.",

  "/components/schemas/AbuseReportRequest/properties/url/description":
    "The page being reported. Any URL is accepted, including one that names nothing on this platform.",

  "/components/schemas/AbuseReportResponse/description":
    "The id, and nothing else.\n\nNot whether the URL resolved, not the artifact, not the owner.",

  "/components/schemas/ArtifactResponse/properties/may_grant_edit/description":
    "May a share on this artifact grant `edit`? The `share.editor_role` entitlement of the owning account, answered here so a client does not have to provoke a 402 to find out. Pro and Team: a free account has no editor role at all. What an editor may then do is `capabilities`, not this field.\n\nA grantee sees it for the same reason they see `editors_may_share`: an editor sharing onwards needs to know which permissions the dialog may offer. It says nothing else about the owner's account.",

  "/components/schemas/BillingState/properties/status/description":
    "The Stripe subscription's status, verbatim, or null when there is none. With more than one, the newest that is paying; if none is, one that is `past_due`, or else the newest. Every subscription field here is that one's. Reported for a person to read and for support.",

  "/components/schemas/Capabilities/properties/set_live/description":
    "May move the live pointer: release and rollback. A member always may. An editor may when the owning account allows editors to set the live version, which is off on every plan for now.",

  "/components/schemas/CreateArtifactRequest/properties/visibility/description":
    "`private`: a draft, which only you can open until you share it with the team (teams only; refused with `PRIVATE_DRAFTS_DISABLED` while drafts are switched off). `workspace`: every member of the workspace; with no `folder_id` it is filed where a publish is filed by default (your reserved member folder, if the team gave you one). Omitted: on a team, a credential pinned to it (an API token, an MCP connector) publishes to your Drafts, and only you can see it until you share it or move it to the team; a signed-in session and a personal workspace get `workspace`. A `folder_id` decides either way: one of your draft folders makes a draft, a team folder a workspace item. Republishing never changes it.",

  "/components/schemas/PublishRequest/properties/visibility/description":
    "`private`: a draft, which only you can open until you share it with the team (teams only; refused with `PRIVATE_DRAFTS_DISABLED` while drafts are switched off). `workspace`: every member of the workspace; with no `folder_id` it is filed where a publish is filed by default (your reserved member folder, if the team gave you one). Omitted: on a team, a credential pinned to it (an API token, an MCP connector) publishes to your Drafts, and only you can see it until you share it or move it to the team; a signed-in session and a personal workspace get `workspace`. A `folder_id` decides either way: one of your draft folders makes a draft, a team folder a workspace item. Republishing never changes it. Applied only when this publish creates the artifact. With `artifact_id` it may only restate what the artifact already is: a different value is `INVALID_STATE`, before any bytes are stored.",

  "/components/schemas/FolderResponse/properties/site_waiting/description":
    "Site paths a folder mount wants this page at that it is not on, because nobody allowed to publish there has approved it. On a PATCH that renamed or moved this folder, every page beneath it that a folder mount now wants at a path it is not on. A member's rename takes every page under the folder off its old address. It stays off the site until somebody who may presses Publish; nobody else's change puts it on. Public ones first. Each says whether you may publish it (`can_publish`) and what to tell the reader: \"Waiting for an admin to publish this\", or \"Not on your site yet\" for somebody who can. Only ever filled for the workspace's own people; empty for anyone else.",

  "/components/schemas/GeneralAccessResponse/properties/expires_at/description":
    "When this grant stops, or null for no expiry of its own.\n\n**The tier's window is separate and also applies.** An owner on a tier with `share.link_expiry_hours` is bounded by that too, measured from the artifact's first publish, so a null here does not mean forever.",

  "/components/schemas/MeteredUsage/description":
    "Requests, bandwidth and storage, against their allowances.\n\nThe monthly numbers are month-to-date sums, updated about once an hour, so they lag real traffic by up to about an hour.",

  "/components/schemas/QuotaUsage/properties/metered/description":
    "Requests, bandwidth and storage against this owner's allowances, the current period, and whether usage is near or over an allowance. What the dashboard's Usage page and banner render, and what an agent reads to know how close an account is to its allowance.",

  "/components/schemas/UsageMeter/description":
    "One meter: what was used, against what, and when it starts again.",

  "/components/schemas/UnsubscribeResponse/properties/scope/description":
    "What was stopped: `share_notify` (share and team-invite emails), `usage_alerts` (the 80% / 100% usage emails) or `comment_notify` (comment-reply emails, which are no longer sent; only a link in an older email carries it). These are the only scopes an unsubscribe link can carry, so a sign-in email is never affected.",

  "/components/schemas/CreateApiTokenResponse/properties/token/description":
    "Shown once. Platform (pl4m.com) cannot show it again.",

  "/components/schemas/UpdateOwnerRequest/properties/logo_url/anyOf[0]/description":
    "An absolute `https://` URL for the workspace logo: printable ASCII (punycode hosts, percent-encoded paths), no `user:password@`. `javascript:`, `data:`, `http:` and relative URLs are refused. A reference only — Platform (pl4m.com) does not host the image.",

  "/components/schemas/QuotaResponse/properties/entitlements/description":
    "Every entitlement key and its effective value for this owner: a boolean, a number, or null for unlimited. Overrides are already applied, so a client never has to know which tier anybody is on, and must not branch on one. `handle.claim` says whether this account may choose its whole username. To see whether it has a site, read `may_enable_site` on the owner.",

  "/components/schemas/QuotaResponse/properties/purchasable_addons/description":
    "Add-ons this owner can buy right now, as `{add-on key: the entitlement key it raises}`, for example `{\"storage_block\": \"storage.max_bytes\"}` on a paying Team. A client can offer \"add storage\" instead of \"contact sales\" without knowing which plan sells what. Buying one is `PUT /v1/billing/addons/{key}`, for the team's owners and admins.",

  "/components/schemas/OwnerGeneralAccessResponse/properties/allowed/description":
    "The effective value: the explicit choice if there is one, otherwise the default for this kind of owner.",

  "/components/schemas/OwnerGeneralAccessResponse/properties/explicit/description":
    "False when nobody has chosen yet, so `allowed` is the kind's default.",

  "/components/schemas/SetOwnerGeneralAccessRequest/properties/allowed/description":
    "May this account's artifacts be set to 'Anyone with the link'? An organisation starts with this off; a personal account starts with it on. Turning it off stops new public links and also stops serving the ones already set, because it is checked on every request, so it is a way to take an account's public pages down, not only to stop more appearing.",

  "/components/schemas/PublishRequest/properties/archive/description":
    "A zip or tar.gz, base64-encoded. This is how a `dist/` upload arrives: one archive per publish.",

  "/components/schemas/SearchResponse/properties/shared/description":
    "Artifacts other people shared with the caller whose title or slug matches: `GET /v1/shared` filtered by the same `q`, prefix matches first. Always empty for a credential pinned to one owner, exactly as that route is. Never overlaps `workspaces`: an artifact of an owner the caller belongs to is listed there instead.",

  "/components/schemas/ShareResponse/properties/expires_at/description":
    "Always set on an email invite, because an invite that waits forever for a sign-up would be an unbounded pending grant. It survives claiming, so the grant an invite produced is bounded too.",

  "/components/schemas/SitePlanResponse/properties/would_succeed/description":
    "Whether the real call would succeed, as far as reading can tell. The write itself is checked again at that moment, so a change made in between (somebody else mounting there) can still refuse it.",

  "/components/schemas/SiteRouteResponse/properties/updated_by/description":
    "Who last moved it. Null if it has never moved, or if that account has since been deleted. A move is authorised against the person making it, not against `created_by`.",

  "/components/schemas/VersionResponse/properties/preview_url/description":
    "Owner-only draft host `<version_uuid>--draft`. Always authenticated, never publicly cached. Absent while the version is `pending`.",

  "/components/schemas/PublishRequest/properties/release/description":
    "Free owners always release. Pro and Team owners default to a draft.",

  "/components/schemas/QuotaDetails/description":
    "Which cap a `QUOTA_EXCEEDED` hit, as data rather than prose.\n\nA message an agent has to parse to find out which limit it ran into is a message that gets parsed wrong. `limit` is the entitlement key, so a caller can look the same key up in `GET /v1/quota`'s `entitlements` and never has to know which tier anybody is on.",

  "/components/schemas/TierLimits/properties/max_bandwidth_bytes_per_month/description":
    "Bytes served per calendar month. Free: 10 GiB. Pro: 1 TiB. Team: 1 TiB. Binary units. Measured and reported, never enforced: nothing is refused against this number.",

  "/components/schemas/TierLimits/properties/max_objects/description":
    "Stored files across every version of every artifact: the sum of each version's `file_count`. Free: 2,000. Pro and Team: 200,000. Checked when an upload starts and again at finalize against the files actually written. Where `storage_hard_stop` is true a refusal is `QUOTA_EXCEEDED` with `details.limit = \"objects.max\"`; otherwise the publish succeeds.",

  "/components/schemas/TierLimits/properties/max_stored_bytes/description":
    "Total bytes the owner may have stored across EVERY version of every artifact, since each version is a full immutable copy. Free: 250 MiB. Pro: 100 GiB. Team: 200 GiB. Null means unlimited. Binary units: \"250 MB\" in copy is 250 MiB = 262,144,000 bytes. Checked when an upload starts, against the declared size, and again at finalize against the real bytes. Going past it refuses a publish only where `storage_hard_stop` is true; otherwise the publish succeeds. An owner already over a lowered cap keeps everything.",

  "/components/schemas/TierLimits/properties/max_versions_kept/description":
    "Free: 2 (live + 1 previous). Null means full version history (Pro and Team). Every kept version counts against `max_stored_bytes`.",
};
