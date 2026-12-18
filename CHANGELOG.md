# Changelog

## [0.2.0](https://github.com/abdellahjebar/paraphe/compare/v0.1.0...v0.2.0) (2026-12-18)


### Features

* **frontend:** answer from the reviewer page ([2c7f2c7](https://github.com/abdellahjebar/paraphe/commit/2c7f2c7efc730430ba46adcb7e9f58b13ee4269f)), closes [#55](https://github.com/abdellahjebar/paraphe/issues/55)
* **frontend:** check the reviewer page with every way of using it ([148de9e](https://github.com/abdellahjebar/paraphe/commit/148de9e3be06a0f56f11dd29fae17624b7060a1b)), closes [#57](https://github.com/abdellahjebar/paraphe/issues/57)
* **frontend:** prepare the reviewer page ([2192ab2](https://github.com/abdellahjebar/paraphe/commit/2192ab20e65a0643e3186d9c2df0e532182da4be)), closes [#54](https://github.com/abdellahjebar/paraphe/issues/54)
* **frontend:** read the plan from the reviewer page ([cb0ec2f](https://github.com/abdellahjebar/paraphe/commit/cb0ec2fdef529b108d26f054b3f5ce41236bb5df)), closes [#56](https://github.com/abdellahjebar/paraphe/issues/56)


### Bug fixes

* **frontend:** name the account button by the text it shows ([1a47f47](https://github.com/abdellahjebar/paraphe/commit/1a47f4771e1b526d092c084b38d5ca8e4c2bd80c)), closes [#51](https://github.com/abdellahjebar/paraphe/issues/51)

## 0.1.0 (2026-12-05)


### Features

* **frontend:** add the Paraphe logo and favicons ([b9bbde9](https://github.com/abdellahjebar/paraphe/commit/b9bbde98cd2ab1b21819fb4a76d9ac4f678a4d16)), closes [#45](https://github.com/abdellahjebar/paraphe/issues/45)
* **frontend:** adopt the Blue on Mist theme ([017bf32](https://github.com/abdellahjebar/paraphe/commit/017bf325cc7a15ad0fad1a856541bb936d07bd3c))
* **frontend:** generate the design tokens and apply them to the interface ([fdfb950](https://github.com/abdellahjebar/paraphe/commit/fdfb9504df309bc538709ae3a82ec41930707bde))
* **frontend:** give the sign-in and password pages a brand panel ([f8643c4](https://github.com/abdellahjebar/paraphe/commit/f8643c4f8d5f53823fc2e507a76709f9eb4bdb37)), closes [#47](https://github.com/abdellahjebar/paraphe/issues/47)
* **frontend:** lay out the password page from the signup-04 block ([85bacc6](https://github.com/abdellahjebar/paraphe/commit/85bacc6bf119a91c88b63c2c9d7bac730358dd13))
* **frontend:** lay out the sign-in page from the login-05 block ([d5deac8](https://github.com/abdellahjebar/paraphe/commit/d5deac8dac7244d0f086a757672cfe8f00812c94))
* **frontend:** redraw the logo mark as a clear lowercase p ([1066eb0](https://github.com/abdellahjebar/paraphe/commit/1066eb07f0dbe9103ff486d11d3f027179ccc6c8)), closes [#49](https://github.com/abdellahjebar/paraphe/issues/49)
* **frontend:** use Inter as the interface font ([b931ee8](https://github.com/abdellahjebar/paraphe/commit/b931ee8e78ab2511e76ac36afb6abc892d4cfa45))


### Bug fixes

* **deps:** update the vulnerable npm dependencies of the interface ([8122270](https://github.com/abdellahjebar/paraphe/commit/812227071e582a00bb6c09e5382f124738fadfb4))
* **frontend:** keep the light secondary text out of the dark theme ([f891e9c](https://github.com/abdellahjebar/paraphe/commit/f891e9ce44895bb9881fe39af87f97c28cffefa3))


### Documentation

* add a contributing guide ([4546534](https://github.com/abdellahjebar/paraphe/commit/45465342efe5402bfb4fc0075d83e73e75907af7))
* add a security policy and pull request and issue templates ([4c406dd](https://github.com/abdellahjebar/paraphe/commit/4c406dda17b7aac2a6405602c4d211a9a9bafa32))
* **adr:** note that workflows may open pull requests for release-please ([6c7ad01](https://github.com/abdellahjebar/paraphe/commit/6c7ad01bd0a4eb28b5d5a440d9831f19d03ab138))
* **adr:** record how work, versions and releases are managed ([cbe058a](https://github.com/abdellahjebar/paraphe/commit/cbe058a4c22e50d1d8b4bf0be9a318b278c83aca))
* **ci:** list the conventions, CodeQL, release and Scorecard workflows ([f1cdc6d](https://github.com/abdellahjebar/paraphe/commit/f1cdc6d05117b43bbb5e2d29b5df7cab643887eb))
* describe the colour theme ([2f5dfbd](https://github.com/abdellahjebar/paraphe/commit/2f5dfbd0dda54c54a2833c4dd67e92c6fb8cfbcd))
* **frontend:** keep the shadcn login-05 block as supplied ([0eb83d8](https://github.com/abdellahjebar/paraphe/commit/0eb83d8e905bc464a0451853abfbf27a9c622063))
* **frontend:** keep the shadcn signup-04 block as supplied ([492805e](https://github.com/abdellahjebar/paraphe/commit/492805ef8811b59b47048ed870715b0ceddd2f70))

## Changelog

## Before 0.1.0 (written by hand)

From 0.1.0 on, each version is written here by release-please from the Conventional Commits (ADR 0007).

### Added

- **One artifact**: `./mvnw package` builds the web interface (`npm ci --ignore-scripts`, type check, Vite build)
  and packages it in the jar; one server serves the interface and the API from one origin. Files with a
  fingerprint are cached for a year, the entry page and the reviewer page are never stored, and an unknown
  address shows the interface's own "page not found" with its real 403/404 status.
- **Review domain**: expected reviewers, opinions, status derived from the effect of each opinion.
- **Audit journal**: append-only, refused at database level (update, delete, truncate).
- **Projects**: work packages, participants with role and specialty, configurable statuses with an
  effect, default reviewers per work package, project membership.
- **Documents**: documents, immutable revisions with a SHA-256 fingerprint, PDF storage behind a port.
- **Review links**: 256-bit tokens stored hashed, expiry, revocation, regeneration.
- **Submission**: send a revision atomically (file, revision, review, links), answer through a link,
  view the plan through a link, record an answer on behalf of a reviewer.
- **Identity**: accounts without public sign-up, bcrypt, sessions, CSRF, lockout, rate limiting,
  forced password change for new accounts, three separate security filter chains.
- **HTTP API**: contractor routes under `/api`, reviewer routes under `/r/{token}`, dashboard,
  history, global error mapping, generated and committed OpenAPI contract.
- **Exact API contract**: required and nullable properties are stated, JSON and PDF media types are declared,
  and the error codes, field error codes and password reasons are closed sets a client can check.
- **Web interface (in progress)**: project skeleton, theme, base components and a typed API client.
- **Error codes**: every error carries a stable `code`; validation errors list `errors` by field.
- **Passwords**: Argon2id, 15 characters minimum, refusal list, account and service names refused; older
  bcrypt hashes are replaced at sign-in.
- **Opened links**: `POST /r/{token}/seen` records the opening after a real gesture; loading the page
  records nothing.
- **Sessions**: explicit 60 minute idle time-out, reported to the interface so it can warn.
- **Waiting thresholds**: per project, when to chase and when a wait is late (defaults 8 and 15
  days); the follow-up screen carries an attention level per reviewer cell.
- **Web interface hosting**: the backend serves the built interface and its routes, with a strict
  content security policy; a reviewer's link opens `/relecture/{token}`.
- **Tests**: 323, including architecture rules, an authorization matrix, a guard-coverage check,
  attack tests against the database role and a full review cycle over real HTTP.
- **Documentation**: glossary, domain model, event catalogue, architecture overview, API
  conventions, security model, ADRs 0001 to 0006, local setup.

### Security

- The application connects as a restricted database role that owns nothing; migrations run as the
  owner. The role cannot update, delete or truncate the evidence tables, drop or disable a trigger,
  alter the schema, create roles or switch triggers off for its session. Proven by attack tests.
- The framework's default generated password is no longer printed at startup.
- Error bodies never repeat the request path, which on a review link is the token.
- A project or resource the caller may not use is indistinguishable from one that does not exist.

### Not yet

- Web interface, spreadsheet import, deployment, backups, pilot.
