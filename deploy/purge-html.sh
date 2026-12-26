#!/usr/bin/env bash
# Purges the site's pages from the CDN's cache (S7.2-T1), run by the deploy and rollback workflows
# once a release has started:
#   deploy/purge-html.sh <commit sha> [<commit sha>…]
# Give the release now live and the one it replaced, so pages only the old one had go too. Each
# release's web image lists its files. Everything outside the hashed folders is purged, by every URL
# Caddy serves it at (deploy/Caddyfile), never the hashed files: open tabs of the old release still
# load theirs from the edge, and the new web image no longer has them. The hashed folder is
# /assets/ since the Vite build (S7-T15), /_next/static/ before it; both are skipped while a
# release from before the switch can still be the outgoing one.
# The CDN answers success even when it evicts nothing (card 296: the home page outlived a purge),
# so afterwards each URL is loaded once, and the script fails if any still serves a copy cached
# before the purge.
# Needs CLOUDFLARE_PURGE_TOKEN (Cache Purge on this zone only) and CLOUDFLARE_ZONE_ID.
set -euo pipefail

readonly SITE=https://prrev.you
readonly IMAGE=ghcr.io/${GITHUB_REPOSITORY:?}/web
# URLs per purge request: the free plan's limit.
readonly BATCH_SIZE=30
# Checks after the purge, and the wait before each, for an eviction still spreading to the edge.
readonly VERIFY_TRIES=3
readonly VERIFY_DELAY_SECONDS=5
# A copy cached just after the purge can show an age a second above the time since it, by rounding.
readonly AGE_SLACK_SECONDS=1
: "${CLOUDFLARE_PURGE_TOKEN:?}" "${CLOUDFLARE_ZONE_ID:?}"

# The files in a release's site folder, relative to it. Runs in a command substitution, where
# set -e doesn't apply, so every step returns its own failure.
site_files() {
  local container
  docker pull --quiet "$IMAGE:$1" >/dev/null || return
  container=$(docker create "$IMAGE:$1") || return
  docker export "$container" | tar -t | sed -n 's|^srv/site/||p' || return
  docker rm "$container" >/dev/null
}

# A file's URLs: its own path, and for a page also the paths Caddy's try_files maps to it.
page_urls() {
  local file
  while read -r file; do
    case $file in
      '' | */ | assets/* | _next/static/* | .* | */.*) continue ;;
    esac
    echo "$SITE/$file"
    case $file in
      index.html) echo "$SITE/" && echo "$SITE/index" ;;
      */index.html) echo "$SITE/${file%/index.html}" ;;
      *.html) echo "$SITE/${file%.html}" ;;
    esac
  done
}

purge() {
  jq -Rn '{files: [inputs]}' |
    curl --fail-with-body -sS --max-time 30 -X POST \
      "https://api.cloudflare.com/client/v4/zones/$CLOUDFLARE_ZONE_ID/purge_cache" \
      -H "Authorization: Bearer $CLOUDFLARE_PURGE_TOKEN" \
      -H 'Content-Type: application/json' \
      --data @- |
    jq -e '.success' >/dev/null
}

# The age of the copy the edge serves for a URL, in seconds; 0 for one fresh from the origin, which
# sends no Age. Any status counts: the outgoing release's pages may be 404s now.
edge_age() {
  local headers
  headers=$(curl -sS -o /dev/null -D - --max-time 20 "$1") || return
  awk -F': *' 'tolower($1) == "age" { age = $2 + 0 } END { print age + 0 }' <<<"${headers//$'\r'/}"
}

# Fails, listing them, if any URL still serves a copy older than the purge that began at `since`.
verify() {
  local since=$1 try url age stale=()
  shift
  for ((try = 1; try <= VERIFY_TRIES; try++)); do
    sleep "$VERIFY_DELAY_SECONDS"
    stale=()
    for url in "$@"; do
      age=$(edge_age "$url") || { echo "Couldn't load $url" >&2 && return 1; }
      ((age <= $(date +%s) - since + AGE_SLACK_SECONDS)) || stale+=("$url (age ${age}s)")
    done
    ((${#stale[@]} == 0)) && return
  done
  echo "The CDN still serves these from before the purge:" >&2
  printf '  %s\n' "${stale[@]}" >&2
  return 1
}

main() {
  local sha url since files='' urls=()
  (($# > 0)) || { echo "usage: $0 <commit sha>..." >&2 && exit 2; }
  for sha in "$@"; do
    [[ $sha =~ ^[0-9a-f]{40}$ ]] || { echo "Not a commit sha: $sha" >&2 && exit 2; }
  done
  # One release at a time, so a failed pull stops the script instead of purging only the other.
  for sha in "$@"; do
    files+=$(site_files "$sha")$'\n'
  done
  while read -r url; do urls+=("$url"); done < <(printf '%s' "$files" | page_urls | sort -u)
  ((${#urls[@]} > 0)) || { echo "No pages found in the web images" >&2 && exit 1; }
  echo "Purging ${#urls[@]} URLs from the CDN cache:"
  printf '  %s\n' "${urls[@]}"
  since=$(date +%s)
  for ((i = 0; i < ${#urls[@]}; i += BATCH_SIZE)); do
    printf '%s\n' "${urls[@]:i:BATCH_SIZE}" | purge
  done
  verify "$since" "${urls[@]}"
  echo "Purged ${#urls[@]} URLs; none is still served from before the purge"
}

main "$@"
