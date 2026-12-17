#!/usr/bin/env bash
# One-time server setup for Ubuntu 24.04. Run as root from a checkout of this repo; safe to run again:
#   deploy/setup.sh <public key file for the deploy user> [--cdn-only]
# --cdn-only (S7-T36) lets only the CDN reach ports 80 and 443 and switches Caddy to the CDN's
# origin certificate. It's remembered, so later runs keep it. To undo it, delete $CDN_ONLY and run
# this again.
set -euo pipefail
umask 022

SOURCE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
readonly SOURCE
readonly BASE=/opt/pr-intelligence
readonly ENV_FILE=/etc/pr-intelligence.env
readonly CDN_ONLY=/etc/pr-intelligence-cdn-only
readonly ORIGIN_DIR=/etc/caddy/origin
readonly ORIGIN_CERT=$ORIGIN_DIR/cert.pem
readonly ORIGIN_KEY=$ORIGIN_DIR/key.pem
# The firewall rules for the CDN's ranges carry this comment, so a refresh can find old ones.
readonly CDN_RULE=cdn

check_preconditions() {
  [[ $EUID -eq 0 ]] || { echo "Run this as root" >&2; exit 1; }
  ssh-keygen -l -f "${1:-}" >/dev/null 2>&1 && [[ $# -eq 1 || ($# -eq 2 && $2 == --cdn-only) ]] || {
    echo "usage: deploy/setup.sh <public key file for the deploy user> [--cdn-only]" >&2
    exit 1
  }
  if grep -q "PRIVATE KEY" "$1"; then
    echo "$1 is a private key. Use the .pub file" >&2
    exit 1
  fi
  # The firewall only opens port 22, so another SSH port would lock you out.
  # Not `grep -q`: it exits early, which makes sshd fail and `pipefail` report that.
  # sshd needs /run/sshd, which is missing until the first SSH login after a boot.
  install -d -m 755 /run/sshd
  sshd -T | grep -x "port 22" >/dev/null || { echo "SSH must listen on port 22" >&2; exit 1; }
}

install_packages() {
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -q
  apt-get install -qy ca-certificates curl gpg libatomic1 sudo ufw xz-utils
  curl -fsSL https://dl.cloudsmith.io/public/caddy/stable/gpg.key |
    gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -fsSL https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt \
    -o /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -q
  apt-get install -qy caddy
}

install_node() {
  local version arch name tmp
  version=$(tr -d '[:space:]' <"$SOURCE/../.nvmrc")
  case $(dpkg --print-architecture) in
    amd64) arch=x64 ;;
    arm64) arch=arm64 ;;
    *) echo "Unsupported CPU architecture" >&2; exit 1 ;;
  esac
  name="node-v$version-linux-$arch"
  if [[ ! -x /opt/$name/bin/node ]]; then
    tmp=$(mktemp -d)
    curl -fsSL "https://nodejs.org/dist/v$version/$name.tar.xz" -o "$tmp/$name.tar.xz"
    curl -fsSL "https://nodejs.org/dist/v$version/SHASUMS256.txt" -o "$tmp/SHASUMS256.txt"
    (cd "$tmp" && grep " $name.tar.xz\$" SHASUMS256.txt | sha256sum -c -)
    tar -xJf "$tmp/$name.tar.xz" -C /opt --no-same-owner
    rm -rf "$tmp"
  fi
  ln -sfn "/opt/$name" /opt/node
  /opt/node/bin/node --version
}

create_users() {
  id app >/dev/null 2>&1 || useradd --system --user-group --no-create-home --shell /usr/sbin/nologin app
  # No password is set, so the key is the only way in.
  id deploy >/dev/null 2>&1 || useradd --create-home --user-group --shell /bin/bash deploy
  install -d -m 700 -o deploy -g deploy /home/deploy/.ssh
  # `restrict` turns off port forwarding and terminals; the workflow only runs commands.
  printf 'restrict %s\n' "$(cat "$1")" >/home/deploy/.ssh/authorized_keys
  chown deploy:deploy /home/deploy/.ssh/authorized_keys
  chmod 600 /home/deploy/.ssh/authorized_keys
}

# Neither user may run anything as root. The deploy user restarts the app through
# pr-intelligence-restart.path instead.
forbid_sudo() {
  local user group
  for user in app deploy; do
    for group in sudo admin; do
      if id -nG "$user" | tr ' ' '\n' | grep -x "$group" >/dev/null; then
        gpasswd -d "$user" "$group"
      fi
    done
    if ! LC_ALL=C sudo -l -U "$user" | grep "is not allowed to run sudo" >/dev/null; then
      echo "$user can still run sudo. Remove its rule from /etc/sudoers or /etc/sudoers.d, then run this again" >&2
      exit 1
    fi
  done
}

create_folders() {
  install -d -m 755 -o deploy -g deploy "$BASE" "$BASE/releases" "$BASE/incoming"
  [[ -e $BASE/restart ]] || install -m 644 -o deploy -g deploy /dev/null "$BASE/restart"
  [[ -e $ENV_FILE ]] || (umask 077 && echo "GITHUB_TOKEN=" >"$ENV_FILE")
  chown root:root "$ENV_FILE"
  chmod 600 "$ENV_FILE"
}

add_swap() {
  if [[ ! -e /swapfile ]]; then
    fallocate -l 2G /swapfile.tmp
    chmod 600 /swapfile.tmp
    mkswap /swapfile.tmp
    mv /swapfile.tmp /swapfile
  fi
  grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' >>/etc/fstab
  swapon --show=NAME --noheadings | grep -x /swapfile >/dev/null || swapon /swapfile
}

# With --cdn-only, the origin certificate must be in place before anything changes. The mode is
# kept in $CDN_ONLY from then on.
check_cdn_only() {
  [[ ${1:-} == --cdn-only || -e $CDN_ONLY ]] || return 0
  if [[ ! -s $ORIGIN_CERT || ! -s $ORIGIN_KEY ]]; then
    echo "--cdn-only needs the CDN's origin certificate in $ORIGIN_CERT and $ORIGIN_KEY" >&2
    exit 1
  fi
  # Caddy runs as the caddy user, which must read the key; nobody else may. `caddy validate` runs
  # as root, so it wouldn't notice if caddy couldn't.
  chown root:caddy "$ORIGIN_DIR" "$ORIGIN_CERT" "$ORIGIN_KEY"
  chmod 750 "$ORIGIN_DIR"
  chmod 644 "$ORIGIN_CERT"
  chmod 640 "$ORIGIN_KEY"
  if ! runuser -u caddy -- test -r "$ORIGIN_KEY"; then
    echo "The caddy user can't read $ORIGIN_KEY. Check the folders above it" >&2
    exit 1
  fi
  touch "$CDN_ONLY"
}

# The ranges listed in cdn-ranges.caddy, one per line.
cdn_ranges() {
  grep -oE '^[[:blank:]]+[0-9a-f.:]+/[0-9]+' "$SOURCE/cdn-ranges.caddy" | tr -d '[:blank:]'
}

# Each `ufw allow <rule>` that was added, removed only if it's there.
remove_rule() {
  if ufw show added | grep -qxF "ufw allow $1"; then
    ufw delete allow "$1"
  fi
}

# Removes the CDN rules whose range is no longer in cdn-ranges.caddy, last first so the numbers of
# the rest don't change. The source is the last column before the comment.
remove_old_cdn_rules() {
  local ranges=$1 number source
  ufw status numbered | sed -n "s/^\[ *\([0-9]*\)\] \(.*\)# $CDN_RULE\$/\1 \2/p" |
    awk '{ print $1, $NF }' | sort -rn |
    while read -r number source; do
      grep -qxF "$source" <<<"$ranges" || ufw --force delete "$number"
    done
}

configure_firewall() {
  local ranges range
  ufw default deny incoming
  ufw default allow outgoing
  ufw allow 22/tcp
  if [[ ! -e $CDN_ONLY ]]; then
    ufw allow 80/tcp
    ufw allow 443
    ufw --force enable
    return
  fi
  # The CDN's rules go in before the open ones come out, so the site never closes. The CDN
  # reaches the server over TCP only.
  ranges=$(cdn_ranges)
  [[ -n $ranges ]] || { echo "No ranges in cdn-ranges.caddy" >&2; exit 1; }
  for range in $ranges; do
    ufw allow proto tcp from "$range" to any port 80,443 comment "$CDN_RULE"
  done
  ufw --force enable
  remove_rule 80/tcp
  remove_rule 443
  remove_old_cdn_rules "$ranges"
}

# The Caddy files are checked together in a staging folder before any is installed. tls.caddy
# is the Let's Encrypt one, or the origin certificate's with --cdn-only.
install_caddy_config() {
  local staging tls=tls.caddy
  [[ -e $CDN_ONLY ]] && tls=tls-origin.caddy
  staging=$(mktemp -d)
  install -m 644 "$SOURCE/Caddyfile" "$SOURCE/cdn-ranges.caddy" "$staging/"
  install -m 644 "$SOURCE/$tls" "$staging/tls.caddy"
  if ! caddy validate --adapter caddyfile --config "$staging/Caddyfile"; then
    rm -rf "$staging"
    exit 1
  fi
  install -m 644 "$staging"/{Caddyfile,cdn-ranges.caddy,tls.caddy} /etc/caddy/
  rm -rf "$staging"
}

install_services() {
  install_caddy_config
  install -m 644 "$SOURCE"/pr-intelligence{,-restart}.service "$SOURCE/pr-intelligence-restart.path" /etc/systemd/system/
  systemctl daemon-reload
  systemctl enable pr-intelligence.service pr-intelligence-restart.path caddy.service
  systemctl restart pr-intelligence-restart.path
  # A reload keeps open connections, so switching the certificate doesn't drop visitors.
  systemctl reload-or-restart caddy.service
  # Before the first deploy there is nothing to run yet.
  if [[ -e $BASE/current ]]; then
    systemctl restart pr-intelligence.service
  fi
}

main() {
  check_preconditions "$@"
  install_packages
  check_cdn_only "${2:-}"
  install_node
  create_users "$1"
  forbid_sudo
  create_folders
  add_swap
  configure_firewall
  install_services
  echo "Done. Put the GitHub token in $ENV_FILE, then run the first deploy."
}

main "$@"
