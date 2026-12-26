#!/usr/bin/env bash
# Checks a release's version before it reaches staging (S7.3-T3, from the v0.7.2 post-mortem:
# package.json still said 0.7.1, so the release went live without a tag). Run by CI on PRs into
# staging:
#   deploy/check-release-version.sh <version from package.json> <PR head branch>
# Fails if the version isn't X.Y.Z, if its tag v<version> already exists, or if the head branch is
# release-<a.b.c> with a different version. Needs GH_TOKEN (contents: read) and GH_REPO.
set -euo pipefail

: "${GH_TOKEN:?}" "${GH_REPO:?}"
readonly SEMVER='^[0-9]+\.[0-9]+\.[0-9]+$'

version=${1:?usage: $0 <version> <head branch>}
branch=${2:?usage: $0 <version> <head branch>}

[[ $version =~ $SEMVER ]] || {
  echo "::error::package.json version $version isn't X.Y.Z"
  exit 1
}

if [[ $branch == release-* ]]; then
  [[ ${branch#release-} == "$version" ]] || {
    echo "::error::The branch is $branch but package.json says $version. Set the version to ${branch#release-}"
    exit 1
  }
  branch_note=", and matches $branch"
fi

tag="v$version"
# Only a missing tag passes; any other API error stops the check.
if found=$(gh api "repos/$GH_REPO/git/ref/tags/$tag" --jq .object.sha 2>&1); then
  echo "::error::$tag already exists (on $found). Bump the version in package.json"
  exit 1
fi
[[ $found == *"Not Found"* ]] || {
  echo "::error::Couldn't read $tag: $found"
  exit 1
}
echo "$tag is new${branch_note:-}"
