#!/usr/bin/env bash
# Tests for scripts/next-deploy-tag.sh. Plain bash, no framework.
# Run: bash scripts/next-deploy-tag.test.sh
set -euo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
helper="$here/next-deploy-tag.sh"
fails=0
count=0

check() { # name expected date stdin
  count=$((count + 1))
  got="$(printf '%s' "$4" | bash "$helper" "$3")"
  if [ "$got" = "$2" ]; then
    echo "ok   $1 -> $got"
  else
    echo "FAIL $1: expected $2, got $got"
    fails=$((fails + 1))
  fi
}

d=2026-12-22
check "no tags"                    "deploy-$d.1"  "$d" ""
check "same day .1 exists"         "deploy-$d.2"  "$d" "deploy-$d.1"$'\n'
check "same day .1 and .2 exist"   "deploy-$d.3"  "$d" "deploy-$d.1"$'\n'"deploy-$d.2"$'\n'
check "only other days"            "deploy-$d.1"  "$d" "deploy-2026-12-21.4"$'\n'"deploy-2026-12-23.1"$'\n'
check "other days mixed in"        "deploy-$d.2"  "$d" "deploy-2026-12-21.7"$'\n'"deploy-$d.1"$'\n'
check ".10 sorts after .9"         "deploy-$d.11" "$d" "deploy-$d.9"$'\n'"deploy-$d.10"$'\n'"deploy-$d.2"$'\n'
check "unrelated tags ignored"     "deploy-$d.1"  "$d" "v1.0.0"$'\n'"deploy-$d.x"$'\n'"deploy-$d.1-rc"$'\n'
check "no trailing newline"        "deploy-$d.2"  "$d" "deploy-$d.1"
check "ls-remote format, peeled"   "deploy-$d.3"  "$d" \
  "aaaa"$'\t'"refs/tags/deploy-$d.1"$'\n'"bbbb"$'\t'"refs/tags/deploy-$d.2"$'\n'"bbbb"$'\t'"refs/tags/deploy-$d.2^{}"$'\n'

# A bad date argument must be refused, not silently produce a tag.
count=$((count + 1))
if printf '' | bash "$helper" "2026-1-2" >/dev/null 2>&1; then
  echo "FAIL bad date accepted"; fails=$((fails + 1))
else
  echo "ok   bad date refused"
fi

echo "$((count - fails))/$count passed"
[ "$fails" -eq 0 ]
