/**
 * What the public API reference leaves out, and why.
 *
 * One file, one list. The reason matters more than the entry: an endpoint is
 * dropped here because documenting it would be wrong, not because nobody got
 * round to writing it up — so a later reader can tell "not public" from
 * "not written yet" without going to find whoever did this.
 *
 * It also carries the three things the public document adds, because they are
 * the same decision from the other side: what the reference says about the
 * surface it does publish.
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
      "The same thing for a site handle. Reached through get_site_url and " +
      "`pl4m site open`.",
  },
  {
    path: "/v1/artifacts/by-code/*/frame-token",
    reason:
      "Mints the token the /a/<code> app view frames artifact content with. " +
      "Same category as the two above: the documented ways to get an openable " +
      "URL are get_preview_url and get_site_url, and the URL format is not a " +
      "contract.",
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

  // --- custom domains: live, but not part of this reference --------------
  //
  // Custom domains are on for Pro and Team (one per workspace). These routes
  // stay withheld because there is no supported self-serve surface for
  // managing a hostname yet — the dashboard has no screen for it either —
  // not because the feature is off. Whether they become part of the public
  // reference is a product decision, not a docs one.
  {
    path: "/v1/sites/hostnames",
    reason:
      "Custom domains are live on Pro and Team, but there is no supported " +
      "self-serve way to manage a hostname yet; the add/list routes are " +
      "withheld until there is a supported API surface. Concepts > Custom " +
      "domains documents the feature.",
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
    description: "The things you publish. List, read, rename and delete them.",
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
    name: "link-tokens",
    description: "Share links minted before links were retired: list them, and mark a token revoked. Old /l/ links forward to /a/<code> and follow the artifact's general-access setting, not the token's state. Nothing mints a new one.",
  },
  {
    name: "sites",
    description: "Your personal or org site: what is mounted where, the index, and 301s a move left behind.",
  },
  {
    name: "owners",
    description: "Who you can act as. Orgs, their handles, their members and their invites.",
  },
  {
    name: "api-tokens",
    "x-displayName": "API tokens",
    description: "Personal API tokens: mint, list and revoke.",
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
    description: "Stop share-notification emails to one address.",
  },
];
