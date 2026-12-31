#!/usr/bin/env bash
# Fails when a tracked file, other than the one exempted below, contains an
# email address at atitan.tech or pl4m.com.
# Run: npm run emailcheck
#
# The public addresses are info@pl4m.site (general contact) and
# security@pl4m.site (vulnerability reports). Web addresses such as
# https://pl4m.com are fine: only an @ before the domain matches, or %40, which
# is how a URL can spell it.
#
# One file is exempt: openapi/pl4m.json, a snapshot of the service contract. The
# operations that are not available yet are removed from it (openapi/SOURCE.md);
# the rest is as in the source, an old address included. Nothing publishes it
# directly. scripts/openapi-public.mjs overrides the address in the
# public document and fails if that document still contains an old one.
# Every other tracked file is checked, this one included, so it avoids writing
# such an address too.
set -euo pipefail
cd "$(dirname "$0")/.."

status=0
hits="$(git grep -nIiE '(@|%40)([a-z0-9-]+\.)*(atitan\.tech|pl4m\.com)' -- . ':(exclude)openapi/pl4m.json')" || status=$?

case "$status" in
  0)
    echo "emailcheck: use info@pl4m.site or security@pl4m.site instead:" >&2
    # Long lines (the API contract has some) are cut to stay readable.
    printf '%s\n' "$hits" | cut -c1-200 >&2
    exit 1
    ;;
  1) echo "emailcheck: no atitan.tech or pl4m.com email addresses in tracked files (openapi/pl4m.json is exempt)" ;;
  *) echo "emailcheck: git grep failed with status $status" >&2; exit "$status" ;;
esac
