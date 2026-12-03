#!/usr/bin/env bash
# Checks the Conventional Commits format of a pull request title and of each of its commits (ADR 0007).
# Format: type(area): summary   (area optional, "!" before ":" for a breaking change)
# Locally: BASE_SHA=origin/main HEAD_SHA=HEAD PR_TITLE="feat: ..." .github/scripts/check-conventional-commits.sh
set -euo pipefail

PATTERN='^(feat|fix|perf|refactor|docs|test|ci|build|chore|revert)(\([a-z0-9-]+\))?!?: [^ ].*'
failures=0

check() {
  local label="$1" subject="$2"
  if [[ "$subject" =~ $PATTERN ]]; then
    echo "ok      $label: $subject"
  else
    echo "::error::$label is not in the form \"type(area): summary\": $subject"
    failures=$((failures + 1))
  fi
}

if [[ -n "${PR_TITLE:-}" ]]; then
  check "pull request title" "$PR_TITLE"
fi

while IFS=' ' read -r sha subject; do
  [[ -z "$sha" ]] && continue
  check "commit ${sha:0:7}" "$subject"
done < <(git log --no-merges --format='%H %s' "${BASE_SHA:?BASE_SHA is missing}..${HEAD_SHA:?HEAD_SHA is missing}")

if (( failures > 0 )); then
  echo "$failures message(s) to fix. Types: feat fix perf refactor docs test ci build chore revert."
  exit 1
fi
