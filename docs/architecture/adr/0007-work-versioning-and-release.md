# ADR 0007: How work, versions and releases are managed

- Status: Accepted
- Date: 2026-12-03
- Relates to: [ADR 0001](0001-stack.md), [ADR 0006](0006-web-interface.md)

## Context

Paraphe is meant to be a product that companies can trust with evidence. Until now, changes reached `main` by direct
pushes, no version was ever published, the changelog was written by hand, and nothing in the repository enforced
the checks that run in the continuous integration. One developer works on the project, with a domain expert who
validates the product.

The practices below were checked against Microsoft's engineering playbook and Security Development Lifecycle, the
GitHub documentation and Well-Architected guidance, the DORA research and the OpenSSF Scorecard, and kept identical to
the owner's other repository where nothing in Paraphe required a difference.

## Options considered

**How pull requests are merged**
- **Squash**: one commit per pull request on `main`; the commits of the branch only stay on the pull request page.
  The usual choice of very large repositories (for example `dotnet/runtime`).
- **Rebase**: every commit kept, but copied with new identifiers and no link to its pull request.
- **Merge commit**: every commit kept as it was written, plus one commit that groups the pull request.

**How versions are published**
- **semantic-release**: publishes on every merge, with no decision step.
- **Changesets**: a note to write in every pull request, designed for several published npm packages.
- **release-please**: reads the commits and keeps a "version pull request" up to date; merging it publishes.

## Decision

**Work.** Every change starts from an issue (user story, technical task, decision or bug, each with its form) and
reaches `main` through a pull request that closes it. Branches are named `type/N-short-title`, stay small and live for
a few days at most (DORA: short-lived branches, small batches). Nothing is pushed directly to `main`, documentation
included. Issues are grouped by milestone, one per version.

**Commits.** [Conventional Commits 1.0](https://www.conventionalcommits.org/en/v1.0.0/), in English, checked by the
continuous integration on the title of every pull request and on every one of its commits (`conventions` job). Types:
`feat`, `fix`, `perf`, `refactor`, `docs`, `test`, `ci`, `build`, `chore`, `revert`; `!` before `:` marks a breaking
change. Every commit becomes part of the official history: no "wip", no "fix typo".

**Merge.** Merge commit only; squash and rebase are turned off in the repository settings, and the branch is deleted
after the merge. It is the only method that keeps every commit, its author, its date and its identifier while keeping
the pull request as a group; `git log --first-parent main` gives one line per pull request. The merge commit keeps
GitHub's standard title ("Merge pull request #N from ...") and gets a neutral body ("Pull request #N", set by
`.github/scripts/merge-pr.sh`): release-please reads commit bodies too, and a body that repeats the pull request title
would appear twice in the changelog.

**Versions.** [SemVer 2.0.0](https://semver.org/) with release-please. One version for the product (`version.txt`,
carried into `backend/pom.xml` and `frontend/package.json`). While the version is `0.x`, a breaking change raises the
minor number; `1.0.0` marks the first pilot on a real site. The version pull request updates `CHANGELOG.md`; merging it
is the decision to publish.

**Release.** Releases are immutable: once published, neither the files nor the tag can change. The release job of
`.github/workflows/release.yml` therefore creates the release as a draft, attaches the jar and the bills of materials,
attests their provenance (GitHub artifact attestations, SLSA Build Level 2), then publishes it, which creates the tag
`vX.Y.Z`. release-please only prepares the version pull request (`skip-github-release`).

**The API contract** keeps its own version (`info.version` of the OpenAPI document), changed by hand in the pull
request that changes the contract: major for a removed or renamed route or field, a new required field or a changed
type, with an ADR; minor for an added route or optional field; patch for descriptions and examples.

**Protection of `main`** (repository ruleset): pull request required; required checks `backend`, `frontend`,
`end-to-end`, `supply-chain`, `conventions` and CodeQL; merge commit only; no force push, no deletion. No one may
bypass the rules; in an emergency the ruleset is disabled, the reason written in an issue, and enabled again.
A second ruleset forbids moving or deleting a version tag `v*`. Commits must be signed once the owner's signing key
is registered.

**Security in the cycle** (Microsoft SDL, OpenSSF Scorecard): CodeQL on Java, TypeScript and the workflows; Dependabot
alerts, security updates and weekly version updates after 14 days; secret scanning with push protection; private
vulnerability reporting and `SECURITY.md`; GitHub Actions pinned to a commit, required by the repository settings;
workflows read-only by default; bills of materials and a licence gate in every pull request; OpenSSF Scorecard weekly.

**Review.** Microsoft's SDL asks for a review by a separate person before code enters a release. With one developer
this cannot be met; it is compensated, not ignored: a review checklist in every pull request, the blocking checks
above, and an assisted review that the owner reads before merging. A human review becomes required, with `CODEOWNERS`,
as soon as a second developer joins.

## Consequences

- Good: no commit is lost or rewritten; every commit leads back to its pull request, then to its issue.
- Good: versions, changelog and release notes come from messages already written.
- Good: a published version cannot be altered, and anyone can check where its jar was built.
- Good: a compromised third-party action cannot come in through a moved tag.
- Bad: every commit must be clean; a messy branch pollutes the history for good.
- Bad: the history of `main` is not linear; it is read with `--first-parent`.
- Bad: a pull request opened with the workflow token starts no workflow, and checks started by `workflow_dispatch`
  do not count for a pull request (tried first, issue #36). release-please therefore works with a token of a GitHub App
  installed on the repository: generated for each run, valid one hour, limited to contents and pull requests, and not
  tied to a person. Its client id is the variable `RELEASE_APP_CLIENT_ID`, its private key the secret
  `RELEASE_APP_PRIVATE_KEY`. Workflows are not allowed to open pull requests themselves.
- Bad: the root version of `package-lock.json` is not updated by release-please (no effect on `npm ci`).
- Not available on a personal account: the merge queue (organisations only). Not needed with one developer.

## Revision triggers

- A second regular contributor: required review, `CODEOWNERS`, possibly an organisation and a merge queue.
- Several versions in production at the same time: release branches with fixes carried from `main` (Microsoft's
  Release Flow).
- A deployed service: environments with protection rules, a threat model reviewed at each release, a dynamic security
  scan (OWASP ZAP) in the continuous integration.
