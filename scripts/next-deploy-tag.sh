#!/usr/bin/env bash
# Print the next deploy tag for a UTC date: deploy-YYYY-MM-DD.N
#
# A pure function of its input, so it can be unit-tested
# (scripts/next-deploy-tag.test.sh):
#   stdin  existing tags, one per line. Bare names (`deploy-2026-12-22.1`) or
#          `git ls-remote --tags` lines (`<sha>\trefs/tags/<name>[^{}]`).
#   $1     the date, YYYY-MM-DD (the caller passes `date -u +%F`).
#
# N is one more than the highest N already used on that date (numeric, so .10
# follows .9), starting at 1. Tags from other days are ignored.
#
# Usage: git ls-remote --tags origin | scripts/next-deploy-tag.sh "$(date -u +%F)"
set -euo pipefail

if [ "$#" -ne 1 ] || ! printf '%s' "$1" | grep -Eq '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'; then
  echo "usage: $0 YYYY-MM-DD < tag-list" >&2
  exit 2
fi
day="$1"

max=0
while IFS= read -r line || [ -n "$line" ]; do
  name="${line##*refs/tags/}"   # drop an ls-remote "<sha>\trefs/tags/" prefix
  name="${name%^\{\}}"          # drop a peeled-tag "^{}" suffix
  case "$name" in
    "deploy-$day".*) n="${name#"deploy-$day".}" ;;
    *) continue ;;
  esac
  case "$n" in
    '' | *[!0-9]*) continue ;;  # not a plain counter: not ours
  esac
  n=$((10#$n))
  if [ "$n" -gt "$max" ]; then max="$n"; fi
done

echo "deploy-$day.$((max + 1))"
