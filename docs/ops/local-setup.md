# Run it locally

## Prerequisites

- **JDK 25** (set `JAVA_HOME`). A Microsoft or Temurin build both work.
- **Docker Desktop**, running. It provides PostgreSQL for development and for the tests.

Maven is not needed: the wrapper (`./mvnw`) downloads it.

## Run the tests

```
cd backend
./mvnw -B test
```

296 tests. The first run pulls the PostgreSQL image, so it takes a few minutes. Tests start their own
database containers; nothing needs to be running beforehand.

Without Docker you can still run the domain tests:

```
./mvnw -B -Dtest=RevisionReviewTest test
```

## Run the application

```
cd backend
docker compose up -d                    # PostgreSQL 17 on 127.0.0.1:5433, creates both roles
export PARAPHE_BOOTSTRAP_EMAIL=you@example.org
export PARAPHE_BOOTSTRAP_PASSWORD='a long passphrase of your own'
./mvnw spring-boot:run
```

## One build, one server

`./mvnw package` also builds the web interface (Node 22+ and npm are needed) and puts it in the jar, so
the whole product starts with one command and answers on one address:

```
./mvnw package
java -jar target/paraphe-backend-*.jar
```

`-Dskip.frontend=true` skips the interface (backend work only; `./mvnw test` never builds it). While working on
the interface itself, `npm run dev` in `frontend/` serves it with hot reload and forwards `/api` and `/r/` to
the backend on 8080.

On the first start, with no account in the database, the account above is created. The password is
read, hashed and never printed. Leaving the variables in place on later starts is harmless.

Check it is up:

```
curl http://localhost:8080/actuator/health
```

## Run the end-to-end tests

They drive a real browser against the real backend and a throw-away PostgreSQL, so they need all three
running. Use passphrases of your own for the two accounts; nothing here is kept.

```
cd backend
docker compose up -d
export PARAPHE_BOOTSTRAP_EMAIL=admin@exemple.test
export PARAPHE_BOOTSTRAP_PASSWORD='<a passphrase of your own, 15 characters or more>'
export PARAPHE_ADMIN_CREATE_USER_EMAIL=nouvelle@exemple.test        # must choose its password at first sign-in
export PARAPHE_ADMIN_CREATE_USER_PASSWORD='<another passphrase of your own>'
export SESSION_IDLE_TIMEOUT=90s                                      # so the session expiry can be watched
export PARAPHE_RATE_LIMIT_REVIEWER_REQUESTS_PER_MINUTE=1000              # the tests open reviewer links faster than the limit of 60 a minute
./mvnw spring-boot:run
```

In a second terminal, the front end (it forwards `/api` and `/r` to the backend):

```
cd frontend
npm run dev
```

In a third, the tests (they use the Microsoft Edge already on the machine):

```
cd frontend
export E2E_ADMIN_PASSWORD='<the first passphrase>' E2E_NEW_PASSWORD='<the second passphrase>'
npm run e2e                                   # about two minutes: one scenario waits for a real session to expire
```

The accounts are created once, so start again from an empty database for each run:
`docker compose down -v`, then `docker compose up -d`.

To check the packaged jar instead of the development server (headers, cache, content security policy), build and start it
(`./mvnw package`, then `java -jar target/paraphe-backend-0.0.1-SNAPSHOT.jar` with the same variables) and run the tests with
`E2E_BASE_URL=http://localhost:8080 E2E_SERVED_BUILD=1 npm run e2e`. That is what the CI does; see [ci.md](ci.md).
The tests also include an accessibility check with axe, in the light and the dark theme, on every page the interface offers.
The reviewer page tests (`e2e/reviewer.spec.ts`) create their own made-up sites through the API, with the first account,
the same way as the script below. `e2e/reviewer-checks.spec.ts` checks the same page with every way of using it: the
keyboard alone, three widths and both themes with axe, 320 px wide and a phone held sideways, text spacing, reduced
motion, a file that is not a PDF, and what the accessibility tree says.

## The two database roles

| Role | Used by | Can |
|---|---|---|
| `paraphe` (owner) | Flyway, at startup | Create and change the schema |
| `paraphe_app` | The running application | Only what migration `V10` grants: it cannot change or delete the evidence, drop a trigger, or alter the schema |

`docker compose up` creates `paraphe_app` on the first start of an empty database, from
`backend/db/create-app-role.sql`. See [ADR 0005](../architecture/adr/0005-database-roles.md).

**If you already have a local database volume from before this change**, it has no
`paraphe_app` role and migration `V10` will stop with a message saying so. Either recreate the
database (this erases its data):

```
docker compose down -v
docker compose up -d
```

or create the role once, by hand:

```
docker exec -i paraphe-postgres psql -U paraphe -d paraphe < db/create-app-role.sql
```

## Add a second account

An account created by an administrator must choose its own password at first sign-in. Start the
application once with:

```
--paraphe.admin.create-user.email=colleague@example.org
--paraphe.admin.create-user.password='a temporary passphrase'
--paraphe.admin.create-user.display-name='Colleague'
--paraphe.admin.create-user.projects=<project-id>,<another-project-id>
```

then remove the arguments.

## Test data for the reviewer page

A script creates, through the API, a made-up site ready for the reviewer page: a project with its default statuses,
a work package, two reviewers, a document and a revision with a three-page test plan, sent to both. It prints the
reviewers' personal links. Nothing in it is real, and each run creates a new project.

```
cd frontend
SEED_BASE_URL=http://localhost:8080 SEED_PASSWORD='<the passphrase of the first account>' npm run seed:review
```

`SEED_EMAIL` changes the account (default `admin@exemple.test`). With `SEED_SUPERSEDE=1` a second revision is sent
afterwards, so the first links show a replaced revision. The links work with the development server too: replace
the host by `localhost:5173`.

## Settings you may need

| Setting | Default | Purpose |
|---|---|---|
| `PUBLIC_BASE_URL` | `http://localhost:8080` | Prefix of the review links given to the contractor |
| `SESSION_COOKIE_SECURE` | `false` | Set `true` behind HTTPS |
| `DATABASE_URL`, `DATABASE_USER`, `DATABASE_PASSWORD` | local values, user `paraphe_app` | The **application's** connection (restricted role) |
| `MIGRATION_DATABASE_URL`, `MIGRATION_DATABASE_USER`, `MIGRATION_DATABASE_PASSWORD` | local values, user `paraphe` | The **owner's** connection, used only by Flyway |
| `OPENAPI_ENABLED` | `false` | Serve `/v3/api-docs` (tests and local tooling only) |
| `paraphe.storage.root` | `./data/files` | Where PDFs are kept (ignored by git) |
| `paraphe.storage.max-file-size-bytes` | 26214400 | Upload limit |
| `paraphe.review-link.ttl-days` | 30 | Lifetime of a review link |

Both local database passwords are development defaults and must never be used elsewhere. Elsewhere,
change the application role's password (`ALTER ROLE paraphe_app PASSWORD '...'`) and give the owner's
credentials only to the migration step.

## Changing the API

Routes are described by `docs/api/openapi.json`, generated from the code. After changing a route:

```
./mvnw -B -Dtest=OpenApiContractTest -Dopenapi.update=true test
```

then review the diff of that file.

## Troubleshooting

- **`docker` not found in a shell**: Docker Desktop installs under
  `%LOCALAPPDATA%\Programs\DockerDesktop\resources\bin`, which some shells do not have on `PATH`.
- **Port 5433 already used**: change the mapping in `backend/compose.yaml` and `DATABASE_URL`.
- **A test fails to start**: check Docker Desktop is running before anything else.
