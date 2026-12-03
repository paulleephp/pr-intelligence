#!/usr/bin/env bash
# Checks the live site from outside the server: DNS, HTTPS, Caddy, the app, and its access to GitHub.
set -euo pipefail

readonly SITE=${SITE:-https://prrev.you}
readonly SAMPLE_PR=https://github.com/paulleephp/pr-intelligence/pull/64

check() {
  echo "Checking $1"
  curl -fsS -o /dev/null --max-time 20 --retry 5 --retry-delay 5 --retry-all-errors "$SITE$1"
}

check /
check "/api/pr?url=$SAMPLE_PR"
check "/api/pr/analysis?url=$SAMPLE_PR"
echo "The site is healthy"
