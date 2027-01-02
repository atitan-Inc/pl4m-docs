/**
 * What the public API reference leaves out, and why.
 *
 * One file, one list. The reason matters more than the entry: an endpoint is
 * dropped here because documenting it would be wrong, not because nobody got
 * round to writing it up — so a later reader can tell "not public" from
 * "not written yet" without going to find whoever did this.
 *
 * It also carries what the public document adds (servers, the bearer scheme,
 * tag descriptions) and the contact address it overrides, because they are the
 * same decision from the other side: what the reference says about the surface
 * it does publish.
 *
 * `scripts/openapi-public.mjs` applies this to `openapi/pl4m.json` and prints
 * every kept and dropped operation, so a contract refresh that adds an
 * endpoint shows up in the diff of what was published.
 *
 * Matching is on the OpenAPI path template, exactly as written in the
 * document, and a `*` matches one path segment. A rule drops every method on
 * that path unless it names `methods`, which only one of them needs: a path
 * can carry a public read and a withheld write.
 */

/** @type {{ path: string, methods?: string[], reason: string }[]} */
export const exclude = [
  // --- operational -------------------------------------------------------
  {
    path: "/healthz",
    reason:
      "A liveness probe. It tells a load balancer whether the process is up and " +
      "says nothing a caller can act on.",
  },

  // --- the OAuth consent step -------------------------------------------
  {
    path: "/v1/oauth/consent",
    reason:
      "Half of the connector consent screen. It is driven by a signed-in browser " +
      "session and refuses both personal tokens and OAuth tokens, so it is not " +
      "callable from the public API at all.",
  },
  {
    path: "/v1/oauth/pending/*",
    reason:
      "The other half: what the consent screen reads to render itself. Same " +
      "reason — a browser session drives it, not an API credential.",
  },
  {
    path: "/v1/oauth/asks/*",
    reason:
      "What the page a connected app links to reads when the app asks for more. " +
      "Same reason: only the signed-in person the connection belongs to may read it.",
  },
  {
    path: "/v1/oauth/asks/*/decision",
    reason:
      "Allow or refuse on that page. A token cannot approve a token, so no API " +
      "credential can call it.",
  },
  {
    path: "/v1/oauth/connections",
    reason:
      "Connected apps in Settings: the signed-in person's own connections. It " +
      "refuses every API credential.",
  },
  {
    path: "/v1/oauth/connections/*/*",
    reason: "Disconnect, on the same page. Same reason.",
  },
  {
    path: "/v1/oauth/connections/*/*/scopes/*",
    reason: "Take one permission away, on the same page. Same reason.",
  },
  {
    path: "/v1/oauth/connections/*/*/refusals/*",
    reason: "\"Let it ask again\", on the same page. Same reason.",
  },

  // --- the CLI's sign-in ---------------------------------------------------
  {
    path: "/v1/cli-login/*",
    reason:
      "How `pl4m login` signs in. A signed-in browser session allows or cancels " +
      "on the dashboard's page, and the CLI swaps the one-use code that gives it " +
      "for a key. No API credential can drive it: run `pl4m login`, or make a " +
      "token in the dashboard.",
  },

  // --- credential minting for the viewer path ---------------------------
  {
    path: "/v1/viewer-tokens",
    reason:
      "Mints the short-lived token that opens artifact content. It is reached " +
      "through an MCP tool (get_preview_url) and through `pl4m open`, which are " +
      "the documented ways to get a URL you can open. Publishing the raw minting " +
      "endpoint invites callers to build their own URLs, and the URL format is " +
      "not a contract.",
  },
  {
    path: "/v1/sites/*/viewer-token",
    reason:
      "The same thing for a site handle. Reached through create_site_sign_in_url and " +
      "`pl4m site open`.",
  },
  {
    path: "/v1/artifacts/by-code/*/frame-token",
    reason:
      "Mints the token the /a/<code> app view frames artifact content with. " +
      "Same category as the two above: the documented ways to get an openable " +
      "URL are get_preview_url and create_site_sign_in_url, and the URL format is not a " +
      "contract.",
  },
  {
    path: "/v1/artifacts/by-code/*/unlock",
    reason:
      "Trades a page's password for the unlock that the frame token above and " +
      "a signed-out comments panel take. The browser page behind a protected " +
      "link calls it. A caller sets the password with " +
      "`PUT /v1/artifacts/{artifact_id}/general-access`; it does not enter one.",
  },
  {
    path: "/v1/link-tokens/redeem",
    reason:
      "Unauthenticated, and part of how a share link opens in a browser. A " +
      "caller follows the link; it does not call this.",
  },
  {
    path: "/v1/link-tokens/resolve",
    reason:
      "Unauthenticated, and how a retired /l/ link finds the /a/<code> it now " +
      "forwards to. Same reason as redeem: a caller follows the link; it does " +
      "not call this.",
  },

  // --- the dashboard's own endpoints ------------------------------------
  {
    path: "/v1/shared",
    reason:
      "The dashboard's 'shared with you' list. Every API credential is pinned to " +
      "one owner and an artifact shared with a *person* belongs to no owner, so " +
      "this answers with an empty list for every credential that can reach it. " +
      "There is deliberately no MCP tool over it for the same reason.",
  },
  {
    path: "/v1/invites/claim",
    reason:
      "Runs once, inside the dashboard's sign-in, to attach invites that were " +
      "addressed to an email before the account existed. Nothing else calls it.",
  },
  {
    path: "/v1/signup",
    reason:
      "Creates a new session's personal account, once, behind a Turnstile " +
      "check inside the dashboard's sign-in — like /v1/invites/claim. No " +
      "documented flow reaches it with an API credential.",
  },
  {
    path: "/v1/artifacts/by-code/*",
    reason:
      "A reverse lookup from a content host back to an artifact, used by the " +
      "Worker that serves artifact bytes. It is infrastructure talking to " +
      "infrastructure.",
  },
  {
    path: "/v1/shared/*",
    reason:
      "One row of the dashboard's 'shared with you' list, read when its live " +
      "channel announces a new share. Withheld for the same reason as " +
      "/v1/shared: an API credential is pinned to one owner and has no " +
      "'shared with you' to read.",
  },
  {
    path: "/v1/live/token",
    reason:
      "Mints the dashboard's own push-channel credential. A signed-in browser " +
      "session only; an API token is refused.",
  },
  {
    path: "/v1/downloads/*",
    reason:
      "Redeems the five-minute link that the download route returns as " +
      "`download_url`. A caller follows that URL; it does not build one. " +
      "Same category as link redemption.",
  },
  {
    path: "/v1/early-access/redeem",
    reason:
      "Redeems an early-access invite inside the dashboard's sign-in. Driven " +
      "by a signed-in browser from an invite link, not by an API credential.",
  },
  {
    path: "/v1/early-access/invites/*",
    reason:
      "What an invite link's landing page reads to render itself. " +
      "Unauthenticated and browser-driven, like link redemption.",
  },
  {
    path: "/v1/billing/checkout-intent",
    reason:
      "The embedded checkout on pl4m.com: unauthenticated, behind a bot check, " +
      "and called by that page rather than by an API caller.",
  },
  {
    path: "/v1/billing/checkout-intent/*",
    reason: "As above — the checkout page polling its own progress.",
  },
  {
    path: "/v1/billing/checkout-intent/*/contact",
    reason: "As above — the checkout page attaching the buyer's address.",
  },
  {
    path: "/v1/billing/checkout-handoff",
    reason:
      "Mints the link the dashboard's Upgrade button opens on the pl4m.com " +
      "checkout. A browser hand-off, not an API surface.",
  },

  // --- in flux -----------------------------------------------------------
  {
    path: "/v1/artifacts/*/versions",
    // The GET on this path is kept: listing an artifact's versions is an
    // ordinary public read, and it is what you call before `release`.
    methods: ["post"],
    reason:
      "Phase 1 of the three-phase upload: reserve a pending version. Phases 2 " +
      "and 3 are excluded below and the three only work together, so publishing " +
      "this one alone would document a flow a caller cannot finish. Use " +
      "`POST /v1/publish`.",
  },
  {
    path: "/v1/versions/*/archive",
    reason: "Phase 2 of the three-phase upload. In flux.",
  },
  {
    path: "/v1/versions/*/finalize",
    reason: "Phase 3 of the three-phase upload. In flux.",
  },
  {
    path: "/v1/versions/*/abort",
    reason:
      "Abandons a pending version from the same three-phase upload. In flux " +
      "with the other two phases.",
  },

  // --- in flux / not yet documented ---------------------------------------
  {
    path: "/v1/artifacts/*/db-settings",
    reason:
      "Reads and writes an artifact's database settings, a feature nothing in " +
      "these docs documents yet. Withheld until it is a documented surface.",
  },
  {
    path: "/v1/artifacts/*/views",
    reason:
      "View analytics. Concepts > Analytics documents the dashboard; the " +
      "routes are withheld until they are a supported API surface.",
  },
  {
    path: "/v1/artifacts/*/views/*",
    reason: "As above — the per-artifact analytics breakdowns.",
  },
  {
    path: "/v1/artifacts/*/views.csv",
    reason: "As above — the same per-artifact numbers, as a CSV file.",
  },
  {
    path: "/v1/owners/*/views",
    reason: "As above — a workspace's view analytics.",
  },
  {
    path: "/v1/owners/*/views/*",
    reason: "As above — a workspace's analytics breakdowns.",
  },
  {
    path: "/v1/owners/*/views.csv",
    reason: "As above — the same workspace numbers, as a CSV file.",
  },
  {
    path: "/v1/owners/*/gtm",
    reason:
      "Sets a Google Tag Manager container for an account's pages, part of the " +
      "same analytics surface.",
  },
  {
    path: "/v1/billing/addons/*",
    reason:
      "Team storage add-ons, which an owner or admin sets on the dashboard's " +
      "billing page.",
  },

  // --- signed-in only, or not available yet ------------------------------
  {
    path: "/v1/tokens/*",
    // The DELETE on this path is kept: revoking a token is a public call.
    methods: ["patch"],
    reason:
      "A signed-in person only: an API token or a connected app is refused, so there is no call here to document. It also belongs to a feature that is switched off.",
  },
  {
    path: "/v1/me",
    methods: ["patch"],
    reason:
      "A signed-in person only: an API token or a connected app is refused, so there is no call here to document.",
  },
  {
    path: "/v1/me/notifications",
    reason:
      "A signed-in person only: an API token or a connected app is refused, so there is no call here to document.",
  },
  {
    path: "/v1/owners/personal",
    reason:
      "A signed-in person only: an API token or a connected app is refused, so there is no call here to document. The dashboard uses it when somebody who joined through a team invite asks for a personal workspace.",
  },
  {
    path: "/v1/owners/*/workspaces",
    // The GET on this path is kept: a key connected to the team can list its
    // workspaces, and the ids it returns are what the other calls take.
    methods: ["post"],
    reason:
      "Creates a workspace in a team. A signed-in person only: an API token or a connected app is refused, so there is no call here to document. The person must also be an owner or admin of the team.",
  },
  {
    path: "/v1/owners/*/archive",
    reason:
      "Archives a workspace inside a team. Same reason: a signed-in owner or admin of the team only.",
  },
  {
    path: "/v1/owners/*/unarchive",
    reason:
      "Undoes that. Same reason.",
  },
  {
    path: "/v1/config",
    reason:
      "Which of the deployment's own switches are on, for the dashboard to draw the right screens. Not per caller.",
  },
  {
    path: "/v1/meta",
    reason:
      "The running release and the CLI versions it accepts, which the CLI reads for its own update message.",
  },
  {
    path: "/v1/billing/workspace-plans",
    reason:
      "The prices behind the dashboard's Create team form, for a signed-in person.",
  },

  // --- custom domains: live, but not part of this reference --------------
  //
  // Custom domains are on for Pro and Team (one per workspace). These routes
  // stay withheld because the dashboard is the supported place to manage a
  // hostname, not because the feature is off. Whether they become part of the public
  // reference is a product decision, not a docs one.
  {
    path: "/v1/sites/hostnames",
    reason:
      "Custom domains are live on Pro and Team, and set up in the dashboard. " +
      "The routes are withheld until there is a supported API surface. " +
      "Concepts > Custom domains documents the feature.",
  },
  {
    path: "/v1/sites/hostnames/*",
    reason: "As above — the rest of the custom-domain surface.",
  },
  {
    path: "/v1/sites/hostnames/*/primary",
    reason: "As above.",
  },
  {
    path: "/v1/sites/hostnames/*/refresh",
    reason: "As above.",
  },
];

/**
 * Names the contract carries for a feature that is switched off.
 *
 * `exclude` works on operations, so it cannot take one field out of an answer
 * that is otherwise public. `fields` are removed from every `properties` and
 * `required`, and `enumValues` from every `enum`, wherever they are.
 *
 * The build fails if a rule removes nothing, or if any of these names is still
 * in the public document afterwards, in a description or an example too. When
 * the feature is switched on, delete its entries here and its `exclude` rule.
 *
 * @type {{ fields: string[], enumValues: string[], neverPublish: string[] }}
 */
export const withheldNames = {
  fields: ["opens_links_without_asking"],
  // The audit entry the withheld `PATCH /v1/tokens/{token_id}` writes.
  enumValues: ["api_token.update"],
  // Only checked for, never removed: a server setting that descriptions name.
  neverPublish: ["PL4M_ACTION_APPROVALS"],
};

/**
 * Operations filed under a different group than the contract gives them.
 *
 * The reference has one page per group, at `/api/<group>`, so a group named
 * like a route this site already serves would collide with it at build time.
 *
 * @type {{ from: string, to: string, reason: string }[]}
 */
export const regroup = [
  {
    from: "search",
    to: "artifacts",
    reason:
      "`/api/search` is this site's own search endpoint. `GET /v1/search` finds " +
      "artifacts (and workspaces), so it sits with the artifact operations.",
  },
];

/**
 * The public document's `info.contact.email`.
 *
 * An override, not an addition: the service contract still carries the old
 * contact address, and the snapshot keeps it, so the right address
 * is set when the public document is derived. A contract refresh therefore
 * cannot bring the old one back.
 */
export const contactEmail = "info@pl4m.site";

/**
 * Added to the public document, because the snapshot has neither and a
 * reference without them cannot show a caller a request they could send.
 *
 * Both values are confirmed against the write service's deploy document: the
 * edge routes `app.pl4m.com/api/*` to the service and strips the `/api`
 * prefix, and the service authenticates `Authorization: Bearer <credential>`.
 */
export const servers = [
  {
    url: "https://app.pl4m.com/api",
    description: "Production",
  },
];

export const securitySchemes = {
  bearerAuth: {
    type: "http",
    scheme: "bearer",
    description:
      "A personal API token (`pl4m_pat_…`). The owner is resolved from the " +
      "credential, never claimed by the caller.",
  },
};

/**
 * Operations that take no credential, which the contract does not say. Without
 * this the reference would ask for a token on the calls that give you one.
 *
 * @type {string[]}
 */
export const noCredential = ["/v1/connect/start", "/v1/connect/finish"];

/**
 * Tag metadata, which the snapshot has none of: the service tags its
 * operations but declares no top-level `tags`, so the reference would name a
 * section `audit` and leave a reader to work out that the quota endpoint is in
 * it. These names and one-liners are editorial — they describe the groups, and
 * claim nothing about behaviour that the operations themselves do not say.
 *
 * Order is the order the reference lists them in: publish first, because that
 * is what a caller does first.
 *
 * `x-displayName` is the page title where title-casing the tag name gets it
 * wrong — "api-tokens" becomes "Api tokens" otherwise.
 */
export const tags = [
  {
    name: "publish",
    description: "One call that creates an artifact, uploads it and — depending on the plan — releases it.",
  },
  {
    name: "artifacts",
    description: "The things you publish. List, search, read, rename, move and delete them.",
  },
  {
    name: "versions",
    description: "Every publish is a version. Release one to make it live, or roll the live pointer back.",
  },
  {
    name: "shares",
    description: "Give a named person or an org access to one artifact.",
  },
  {
    name: "folders",
    description: "Organise a workspace's artifacts into folders, share a folder with named people, and see what a folder holds.",
  },
  {
    name: "comments",
    description: "Comment threads on an artifact: start one, reply, resolve, reopen, edit and delete.",
  },
  {
    name: "transfers",
    description: "Move an artifact or a folder from Personal into a team, or between two workspaces of the same team. A dry run says what would change first.",
  },
  {
    name: "tags",
    description: "A workspace's tags, and which artifacts carry them. Tags organise; they never change who can read anything.",
  },
  {
    name: "link-tokens",
    description: "Share links minted before links were retired: list them, and mark a token revoked. Old /l/ links forward to /a/<code> and follow the artifact's general-access setting, not the token's state. Nothing mints a new one.",
  },
  {
    name: "sites",
    description: "Your personal or team site: what is mounted where and who can read it, folders published to it, the index, 301s a move left behind, dry runs, and link checks.",
  },
  {
    name: "owners",
    description: "Who you can act as. Orgs, their handles, their members and their invites.",
  },
  {
    name: "workspaces",
    description: "The workspaces inside a team, besides General, the team's own. The team's owners and admins see all of them, and everybody else the ones they are in.",
  },
  {
    name: "api-tokens",
    "x-displayName": "API tokens",
    description: "Personal API tokens: mint, list and revoke.",
  },
  {
    name: "connect",
    description: "For an agent in a messaging app that can't sign in with OAuth: get a link for the person, then swap the code they send for an API key.",
  },
  {
    name: "audit",
    "x-displayName": "Quota and audit",
    description: "Plan limits and current usage, and the owner's audit log.",
  },
  {
    name: "billing",
    description: "What an account is on, and the hosted Checkout and Customer Portal sessions to change it.",
  },
  {
    name: "abuse",
    description: "Report an artifact or a page.",
  },
  {
    name: "notifications",
    description: "Stop one kind of email to one address, such as share and team-invite emails.",
  },
];
