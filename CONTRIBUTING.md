# Contributing

How a change reaches `main`. The reasons for each rule are in
[ADR 0007](docs/architecture/adr/0007-work-versioning-and-release.md).

## 1. Start from an issue

Open an issue with one of the forms: **user story**, **technical task**, **decision** or **bug**. Labels say the type
(`type:`), the area (`zone:`) and the priority (`prio:`); the milestone says the version it belongs to.

## 2. Branch

One branch per issue, named `type/N-short-title`, for example `feat/42-reviewer-page` or `fix/57-expired-link`.
Keep it small: a branch that lives more than a few days should be split.

## 3. Commit

Every commit becomes part of the official history, so each one is complete and has a clear message in
[Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) format, in English:

```
type(area): what the commit does

Why, in a few lines, when it is not obvious.
```

| Type | For | Effect on the version |
|---|---|---|
| `feat` | Something new for the user | minor |
| `fix` | A bug fixed | patch |
| `perf` | Faster, same behaviour | patch |
| `refactor`, `test`, `docs`, `build`, `ci`, `chore` | Everything else | none |
| `revert` | Undoing an earlier commit | depends |

A `!` before the colon (`feat(api)!: ...`) marks a breaking change. No "wip", no "fix typo": rework the commit before
opening the pull request. Never add a co-author line that is not a person who worked on the change.

Check your messages before pushing:

```
BASE_SHA=origin/main HEAD_SHA=HEAD PR_TITLE="feat(frontend): reviewer page" .github/scripts/check-conventional-commits.sh
```

## 4. Open a pull request

Its title follows the same format; its description starts with `Closes #N` and fills in the checklist of the template.
The pull request is merged only when every required check is green:

| Check | What it proves |
|---|---|
| `backend` | Compilation, unit and integration tests on a real PostgreSQL, architecture rules, API contract |
| `frontend` | Type check, lint, unit tests (contrast of the colour theme included), production build |
| `end-to-end` | The packaged jar in a real browser, accessibility included |
| `supply-chain` | Bills of materials and licence gate |
| `conventions` | Title and every commit in Conventional Commits format |
| CodeQL | No new security finding in Java, TypeScript or the workflows |

How to run the same checks locally: [docs/ops/ci.md](docs/ops/ci.md).

## 5. Merge

Merge commit only, with a neutral body, through the script:

```
.github/scripts/merge-pr.sh 42
```

Do not merge from the web page with the default body: it repeats the pull request title, which release-please would
count a second time in the changelog.

## 6. Versions and releases

release-please keeps a pull request named `chore(main): release X.Y.Z` up to date with the next version and the
changelog. Merging it (with the script, like any pull request) publishes the release: the jar, the bills of materials
and their provenance attestation, then the tag `vX.Y.Z`. A published release cannot be changed.

## 7. Security

Never report a vulnerability in a public issue: see [SECURITY.md](SECURITY.md). Never commit a secret, a real site
document or real personal data; secret scanning blocks the push of known secret formats, the rest is your
responsibility.
