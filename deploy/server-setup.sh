#!/usr/bin/env bash
# Runs setup.sh on the server, as root, from your own computer. Never from GitHub Actions, so GitHub
# never holds root access. The server address comes from DEPLOY_HOST only:
#   DEPLOY_HOST=<address or ~/.ssh/config alias> deploy/server-setup.sh <branch> [--cdn-only]
# --cdn-only: see setup.sh (S7-T36). Rollback: run it again with `main`.
set -euo pipefail

HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
readonly HERE
readonly CHECKOUT=/root/pr-intelligence
readonly DEPLOY_KEY=/root/deploy.pub
readonly SITE=${SITE:-https://prrev.you}

# Set once the server checkout may have moved; from then on a failure prints the rollback.
started=false

on_exit() {
  local status=$?
  if ((status != 0)) && $started; then
    echo >&2
    echo "Failed. To put back the setup from main, run: deploy/server-setup.sh main" >&2
  fi
}
trap on_exit EXIT

stop() {
  echo "$1" >&2
  exit 1
}

# BatchMode: a wrong key fails instead of asking for a password. ConnectTimeout: a wrong address
# fails instead of hanging.
on_server() {
  ssh -o BatchMode=yes -o ConnectTimeout=10 "root@$DEPLOY_HOST" "$@"
}

check_arguments() {
  [[ -n ${DEPLOY_HOST:-} ]] || stop "Set DEPLOY_HOST to the server's address or its Host alias from ~/.ssh/config, e.g.
  DEPLOY_HOST=<address> deploy/server-setup.sh $branch"
  [[ $DEPLOY_HOST != -* ]] || stop "DEPLOY_HOST can't start with -"
  # Branch names go into commands run on the server, so only plain names are allowed.
  [[ $branch =~ ^[A-Za-z0-9._/-]+$ && $branch != -* ]] &&
    git check-ref-format --branch "$branch" >/dev/null 2>&1 || stop "Not a branch name: $branch"
  GIT_TERMINAL_PROMPT=0 git -C "$HERE" ls-remote --exit-code --heads origin "refs/heads/$branch" >/dev/null ||
    stop "No branch $branch on origin"
}

# Fetches on the server without changing its checkout, then prints the current commit, the target
# commit and what changes in the files setup.sh uses. The last line is the target commit's full sha.
show_changes() {
  on_server bash -s -- "$branch" <<EOF
set -euo pipefail
cd $CHECKOUT
if [[ -n \$(git status --porcelain --untracked-files=no) ]]; then
  echo "The server checkout has uncommitted changes:" >&2
  git status --short --untracked-files=no >&2
  exit 1
fi
git fetch -q origin
echo "Server is on: \$(git log -1 --format='%h %s' HEAD)"
echo "Will move to: \$(git log -1 --format='%h %s' "origin/\$1") (origin/\$1)"
echo "Changes in deploy/ and .nvmrc:"
git diff --stat HEAD "origin/\$1" -- deploy .nvmrc
git rev-parse "origin/\$1"
EOF
}

confirm() {
  local answer
  read -r -p "Run setup.sh ${cdn_only:+$cdn_only }from $branch on $DEPLOY_HOST? [y/N] " answer || true
  [[ $answer == y ]] || stop "Stopped. Nothing was changed on the server."
}

# One SSH session. Moves to the commit that was shown, not a newer one pushed since.
run_setup() {
  on_server bash -s -- "$branch" "$target" "$cdn_only" <<EOF
set -euo pipefail
cd $CHECKOUT
if [[ -n \$(git status --porcelain --untracked-files=no) ]]; then
  echo "The server checkout has uncommitted changes" >&2
  exit 1
fi
git fetch -q origin
if [[ \$(git rev-parse "origin/\$1") != "\$2" ]]; then
  echo "origin/\$1 changed since it was shown. Nothing was changed; run this again" >&2
  exit 1
fi
git switch --detach "origin/\$1"
# \${3:-}: ssh joins its arguments into one line, so an empty --cdn-only argument never arrives.
# </dev/null: the rest of this script arrives on stdin, so nothing in setup.sh may read it.
deploy/setup.sh $DEPLOY_KEY \${3:-} </dev/null
EOF
}

# setup.sh doesn't deploy, so the release that should be live is whatever /health reports.
check_site() {
  local health sha
  health=$(curl -fsS --max-time 20 --retry 5 --retry-delay 5 --retry-all-errors "$SITE/health") ||
    stop "$SITE/health doesn't answer"
  [[ $health == *'"status":"ok"'* ]] || stop "Unexpected /health answer: $health"
  sha=$(sed -n 's/.*"release":"\([0-9a-f]*\)".*/\1/p' <<<"$health")
  [[ -n $sha ]] || stop "No release in /health: $health"
  SITE=$SITE "$HERE/check-site.sh" "$sha"
}

branch=${1:-}
cdn_only=${2:-}
[[ -n $branch && ($# -eq 1 || ($# -eq 2 && $cdn_only == --cdn-only)) ]] ||
  stop "usage: deploy/server-setup.sh <branch> [--cdn-only], e.g. deploy/server-setup.sh staging"
check_arguments
changes=$(show_changes) || stop "Couldn't read the server checkout"
target=${changes##*$'\n'}
[[ $target =~ ^[0-9a-f]{40}$ ]] || stop "Couldn't read the target commit"
echo "${changes%$'\n'*}"
confirm
started=true
run_setup
echo
check_site
