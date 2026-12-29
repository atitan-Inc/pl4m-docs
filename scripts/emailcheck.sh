#!/usr/bin/env bash
# Fails when a tracked file contains an email address at atitan.tech or pl4m.com.
# Run: npm run emailcheck
#
# The public addresses are info@pl4m.site (general contact) and
# security@pl4m.site (vulnerability reports). Web addresses such as
# https://pl4m.com are fine: only an @ before the domain matches.
# There is no allow-list, so this file avoids writing such an address too.
set -euo pipefail
cd "$(dirname "$0")/.."

status=0
hits="$(git grep -nIiE '@([a-z0-9-]+\.)*(atitan\.tech|pl4m\.com)')" || status=$?

case "$status" in
  0)
    echo "emailcheck: use info@pl4m.site or security@pl4m.site instead:" >&2
    # Long lines (the API contract has some) are cut to stay readable.
    printf '%s\n' "$hits" | cut -c1-200 >&2
    exit 1
    ;;
  1) echo "emailcheck: no atitan.tech or pl4m.com email addresses in tracked files" ;;
  *) echo "emailcheck: git grep failed with status $status" >&2; exit "$status" ;;
esac
