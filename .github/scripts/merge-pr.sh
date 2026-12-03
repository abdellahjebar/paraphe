#!/usr/bin/env bash
# Merges a pull request the way ADR 0007 says: merge commit, GitHub's standard title, a neutral body.
# The body must not repeat the pull request title: release-please reads commit bodies too, and the change would
# appear twice in the changelog. The branch is deleted by the repository setting.
#   .github/scripts/merge-pr.sh 42
set -euo pipefail

number="${1:?usage: merge-pr.sh <pull request number>}"
gh pr merge "$number" --merge --body "Pull request #$number"
