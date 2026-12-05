#!/usr/bin/env bash
# Checks the live site from outside the server: DNS, HTTPS, Caddy, the app, and its access to GitHub.
# check-site.sh <commit sha that should be live>
set -euo pipefail

readonly SITE=${SITE:-https://prrev.you}
readonly SAMPLE_PR=https://github.com/paulleephp/pr-intelligence/pull/64

load() {
  echo "Checking $1" >&2
  curl -fsS --max-time 20 --retry 5 --retry-delay 5 --retry-all-errors "$SITE$1"
}

check() {
  load "$1" >/dev/null
}

sha=${1:?usage: check-site.sh <commit sha>}
health=$(load /health)
if [[ $health != *"\"$sha\""* ]]; then
  echo "Expected release $sha, got: $health" >&2
  exit 1
fi
home=$(load /)
if [[ ! $home =~ /_next/static/[^\"]+\.js ]]; then
  echo "The home page has no scripts" >&2
  exit 1
fi
check "${BASH_REMATCH[0]}"
check "/api/pr?url=$SAMPLE_PR"
check "/api/pr/analysis?url=$SAMPLE_PR"
echo "The site is healthy"
