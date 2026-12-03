#!/usr/bin/env bash
# Activates a release; goes back to the previous one if it isn't healthy. Run as the `deploy` user by
# .github/workflows/deploy.yml, with the build in incoming/<commit sha>.tar.gz, and by rollback.yml,
# with a release that is still on the server: release.sh <commit sha>
set -euo pipefail
umask 022

readonly BASE=/opt/pr-intelligence
readonly KEEP=3
readonly HEALTH_TIMEOUT=30

# Writing to the restart file makes systemd restart the app (pr-intelligence-restart.path).
# Joined with && because `set -e` is off inside the `if` that calls this.
activate() {
  ln -sfn "$1" "$BASE/current.new" &&
    mv -T "$BASE/current.new" "$BASE/current" &&
    date >"$BASE/restart"
}

# Healthy means this release answers, not an older one that is still shutting down.
is_healthy() {
  local sha=$1 deadline=$((SECONDS + HEALTH_TIMEOUT))
  while ((SECONDS < deadline)); do
    if curl -fsS --max-time 5 http://127.0.0.1:3000/health 2>/dev/null | grep -F "\"$sha\"" >/dev/null; then
      return 0
    fi
    sleep 1
  done
  return 1
}

unpack() {
  local sha=$1 release=$2 archive="$BASE/incoming/$1.tar.gz" partial="$BASE/releases/.partial-$1"
  rm -rf "$partial"
  mkdir -p "$partial"
  tar -xzf "$archive" -C "$partial" --no-same-owner
  rm -rf "$partial/.next/cache"
  ln -s /var/cache/pr-intelligence "$partial/.next/cache"
  mv -T "$partial" "$release"
}

remove_old_releases() {
  local active=$1
  # Newest first; the active release is always kept, even when it was redeployed from an old one.
  find "$BASE/releases" -mindepth 1 -maxdepth 1 -type d ! -path "$active" -printf '%T@ %p\n' |
    sort -rn | tail -n "+$KEEP" | cut -d' ' -f2- | xargs -r rm -rf --
}

main() {
  local sha=${1:-}
  if [[ ! $sha =~ ^[0-9a-f]{40}$ ]]; then
    echo "usage: release.sh <40-character commit sha>" >&2
    exit 2
  fi
  local release="$BASE/releases/$sha" previous is_new=false
  previous=$(readlink "$BASE/current" || true)

  if [[ ! -d $release ]]; then
    if [[ ! -f $BASE/incoming/$sha.tar.gz ]]; then
      echo "Release $sha is no longer on the server (it keeps the last $KEEP)" >&2
      exit 1
    fi
    unpack "$sha" "$release"
    touch "$release"
    is_new=true
  fi
  rm -f "$BASE/incoming/$sha.tar.gz"

  if activate "$release" && is_healthy "$sha"; then
    remove_old_releases "$release"
    echo "Deployed $sha"
    return
  fi

  echo "Release $sha failed its health check" >&2
  if [[ -z $previous || $previous == "$release" ]]; then
    echo "There is no previous release to roll back to" >&2
    exit 1
  fi
  if activate "$previous" && is_healthy "$(basename "$previous")"; then
    echo "Rolled back to $(basename "$previous")" >&2
  else
    echo "The rollback to $(basename "$previous") is not healthy either" >&2
  fi
  # A release that was already on the server has worked before, so it stays.
  if [[ $is_new == true ]]; then
    rm -rf "$release"
  fi
  exit 1
}

main "$@"
