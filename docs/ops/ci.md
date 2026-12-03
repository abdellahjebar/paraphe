# Continuous integration

What runs on every pull request and on every push to `main`, why, and how to run the same checks on your own machine.
The workflow is [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml).

## The five jobs

| Job | What it proves | Roughly |
|---|---|---|
| `backend` | The backend compiles; unit tests; integration tests on a real PostgreSQL (Testcontainers); architecture rules (ArchUnit); the generated API contract matches `docs/api/openapi.json` | 10 min |
| `frontend` | Type check, lint (including accessibility rules), unit tests, production build. The tests also check that every route of the interface is served and permitted by the backend | 2 min |
| `end-to-end` | The packaged jar, started with a real database, in a real browser: sign-in and sign-out, first password change, session expiry, security headers, cache rules, content security policy without a violation, and accessibility with axe (WCAG 2.2 level AA, colour contrast included) in the light and the dark theme | 4 min |
| `supply-chain` | A CycloneDX bill of materials for the backend and for the interface's production dependencies; every dependency's licence is checked against `.github/license-policy.json` | 3 min |
| `dependency-review` | On pull requests only: refuses a new dependency with a known serious vulnerability or a strongly copyleft licence | 1 min |

## The other workflows

| Workflow | What it does |
|---|---|
| [`conventions.yml`](../../.github/workflows/conventions.yml) | The title of the pull request and every commit in Conventional Commits format |
| [`codeql.yml`](../../.github/workflows/codeql.yml) | Static analysis of Java, TypeScript and the workflows, on every pull request, on `main` and every week |
| [`release.yml`](../../.github/workflows/release.yml) | On `main`: keeps the version pull request up to date; when it is merged, publishes the release with its files and their provenance attestation |
| [`scorecard.yml`](../../.github/workflows/scorecard.yml) | OpenSSF Scorecard, on `main` and every week |

`main` cannot receive a change while one of the required checks fails (`backend`, `frontend`, `end-to-end`,
`supply-chain`, `conventions` and CodeQL): see [ADR 0007](../architecture/adr/0007-work-versioning-and-release.md).

## Decisions

- **Actions are pinned to a commit**, not to a tag: a tag can be moved after the fact, a commit cannot. Dependabot proposes the new commit.
- **Install scripts never run** in the front end (`npm ci --ignore-scripts`): a dependency cannot execute code at install time.
- **No secret is used.** The end-to-end job makes throw-away credentials for the run and masks them; nothing is stored.
- **The workflow can only read the repository** (`permissions: contents: read`) and does not keep the checkout credentials.
- **Licence policy**: permissive licences pass; weak copyleft (EPL, MPL, LGPL, CDDL) passes but is listed in every report, because it matters
  if the project's own licence changes; strong copyleft (GPL, AGPL, SSPL) and anything without a declared licence fails.
  The policy and its two aliases are in `.github/license-policy.json`; the gate has its own tests (`.github/scripts/test_check_licenses.py`).
- **Dependabot** waits 14 days after a release before proposing it, and ignores the major versions the project is held back from on purpose
  (Spring Boot, TypeScript, ESLint, PostgreSQL), each with its reason in `.github/dependabot.yml`.
- **Evidence of a failure** (screenshots, traces, the application log) is kept for 7 days; the bills of materials for 90 days.

## Run the same checks locally

```
# backend (Docker must be running)
cd backend && ./mvnw -B -Dskip.frontend=true verify

# frontend
cd frontend && npm ci --ignore-scripts && npm run typecheck && npm run lint && npm test && npm run build

# end to end: see "Run the end-to-end tests" in local-setup.md; add E2E_SERVED_BUILD=1 for the served-build checks

# licences
cd backend && ./mvnw -B org.cyclonedx:cyclonedx-maven-plugin:2.9.1:makeAggregateBom -DoutputFormat=json -DoutputName=bom
cd ../frontend && npm sbom --sbom-format cyclonedx --omit dev --package-lock-only > ../backend/target/bom-frontend.json
cd .. && python3 .github/scripts/check_licenses.py backend/target/bom.json backend/target/bom-frontend.json
```

## Not covered yet

- **Scanning for secrets in the history**: planned with the security review (step 5.2 of the plan).
