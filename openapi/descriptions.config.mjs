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
      /\bRLS\b|\bmigrations?\b|\btables?\b|\brows?\b|\bcolumns?\b|\btriggers?\b|\bunique index\b|\bdeferred constraint\b|\bresolve_[a-z_]+\(\)|\bcan_read_artifact\(\)|\bhosty_[a-z_]+\b|\bdata\/[a-z]+\.[A-Z_]+\b|\b(?:artifacts|versions|owners|owner_members|owner_invites|audit_log|shares|sites|site_access_rules|plan_limits|api_tokens|oauth_tokens|link_tokens)\.[a-z_]+\b/i,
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

  // --- operations ---------------------------------------------------------
  "/paths//v1/publish/post/description":
    "What `publish_artifact` and `pl4m publish` call. One request creates the " +
    "artifact if it does not exist, uploads the bytes, builds them if they need " +
    "building, and — on a Free owner, or with `release: true` — makes the new " +
    "version live. Returns `{ok, artifact_id, version, url, warnings}`.",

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

  "/paths//v1/artifacts/{artifact_id}/link-tokens/post/description":
    "Returns the link once. Only a hash of it is stored, so it cannot be shown " +
    "again — if it is lost, revoke it and mint another. A link-shared artifact " +
    "is **not** public: access is still checked on every request.",

  "/paths//v1/artifacts/{artifact_id}/link-tokens/{link_token_id}/delete/description":
    "Revokes a share link. It stops working within about five minutes at the " +
    "edge, which is a known limitation rather than a bug: the token is verified " +
    "without a lookup, so revocation takes effect when the cached result expires.",

  "/paths//v1/artifacts/{artifact_id}/shares/{share_id}/delete/description":
    "Removes a share, for every target kind including a pending invite. The " +
    "audit log keeps the record of the grant and its removal, and removing the " +
    "share is what lets the same person be invited again.",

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
    "`VALIDATION_ERROR` rather than a third meaning — \"show nothing\" is " +
    "`enabled: false`, and two spellings of one state is how a resolver comes to " +
    "disagree with itself.\n\n" +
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
    "Canonical content URL of the live version, `https://<code>.pl4m.site/`. " +
    "Private by default: opening it needs a viewer token, a share or a link.",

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
    "Claim or change an owner's handle. Lowercase letters, digits and hyphens; at " +
    "most 32 characters; never a reserved label; and never the shape of an " +
    "artifact code, because handles and codes share one namespace of hostnames. " +
    "A handle that breaks a rule is a `VALIDATION_ERROR` naming which.",

  "/components/schemas/ConfigureSiteIndexRequest/properties/enabled/description":
    "A built-in index answers at `/` by default. The owner can switch it off.",

  "/components/schemas/SiteIndexConfig/properties/enabled/description":
    "A built-in index answers at `/` by default. The owner can switch it off.",

  "/components/schemas/CreateLinkTokenRequest/properties/path/description":
    "Where inside the artifact a recipient lands — `/about`, say, so you can " +
    "share the About page rather than `/`. Validated like a viewer token's `path`.",

  "/components/schemas/CreateLinkTokenResponse/properties/url/description":
    "The shareable link, with the token in the URL **fragment** " +
    "(`/l/<slug>#<token>`) so it is never sent to a server and so never reaches " +
    "an access log or a `Referer` header. The slug is cosmetic — derived from the " +
    "title so a recipient can see what they are about to open. The credential is " +
    "the fragment.",

  "/components/schemas/CreateShareRequest/description":
    "Grant read access to exactly one target. By email is the usual call: an " +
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
    "handle is claimed.",

  "/components/schemas/InviteMemberRequest/description":
    "Invite someone to an owner, by user id or by email. By user id when the " +
    "account is known; by email otherwise, which creates a pending invite that " +
    "grants nothing until it is claimed on a first sign-in with that address " +
    "verified. An email that already belongs to a confirmed account is resolved " +
    "to that person and added directly.",

  "/components/schemas/InviteMemberRequest/properties/role/description":
    "No default: a role is always an explicit decision. An `admin` may not grant " +
    "`owner`.",

  "/components/schemas/LinkTokenResponse/description":
    "A share link, without the link itself. It is returned once, when it is " +
    "created.",

  "/components/schemas/MountRouteRequest/description":
    "Mount an artifact at a path on the site. **This is the one call that " +
    "creates a public address**: on a personal site the path is readable by " +
    "anyone, with no credential; on an org site, by every member. The artifact " +
    "must belong to the site's owner.",

  "/components/schemas/MoveRouteRequest/description":
    "Move a route, leaving a 301 behind.",

  "/components/schemas/OwnerKind/description":
    "Whether an owner is a person (`user`) or an org (`org`).",

  "/components/schemas/OwnerPlan/description":
    "Free: a publish goes live. Pro: a publish is a draft until it is released.",

  "/components/schemas/OwnerRole/description": "A member's role in an owner.",

  "/components/schemas/PlanLimits/description": "The limits of the owner's plan.",

  "/components/schemas/PublishResponse/description":
    "A successful publish, release or rollback. `version` is the human-facing " +
    "sequence number; `version_id` is the opaque id used in URLs and in later " +
    "API calls.",

  "/components/schemas/PublishResponse/properties/code/description":
    "The artifact's short code, which is its live host label: the live URL is " +
    "`<code>.pl4m.site`. Permanent and immutable, and not a credential — every " +
    "request to it is still authorised. It sits next to `url` so a caller that " +
    "needs the label does not have to take a URL apart to get it.",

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
    "Who may read a path tree on a site. Two values, and deliberately not more: " +
    "a subtree with its own audience would need its own hostname, because " +
    "everything on one origin can read everything else on it with the visitor's " +
    "access.",

  "/components/schemas/SiteRouteListResponse/description":
    "Everything routed on a site, plus the index and the redirects a move left " +
    "behind. One response rather than three calls, because they are one answer — " +
    "and because three calls would be three chances to render a list of routes " +
    "that disagrees with itself.",

  "/components/schemas/UpdateSiteRequest/description":
    "The site-level title and description, and the site's toolbar switch. There " +
    "is **no `audience` field**, and that is the point: a site's audience follows " +
    "from whether its owner is a person or an org, so an org site cannot be made " +
    "public by a request. The two text fields are a full replacement — omitting " +
    "one clears it.",

  "/components/schemas/VersionResponse/description": "One version of an artifact.",

  "/components/schemas/ArtifactResponse/properties/code/description":
    "The artifact's content-host label: `<code>.pl4m.site`. Immutable, unique, " +
    "and **not a secret** — every request to it is still authorised, so a guessed " +
    "code buys a 403. It stands in for the artifact's id in the host, which was " +
    "36 characters of noise in every share and every screenshot.",

  "/components/schemas/CreateArtifactRequest/properties/slug/description":
    "Unique per owner. A path on your site can be mapped to it.",

  "/components/schemas/UpdateMemberRoleRequest/description":
    "Change a member's role. An org must always keep at least one `owner`, so " +
    "demoting the last one is refused.",

  "/components/schemas/VersionStatus/description":
    "A version is `pending` while its bytes are on their way and `ready` once " +
    "they have been validated and stored. Only a `ready` version can be released.",
};
