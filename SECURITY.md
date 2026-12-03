# Security

## Reporting a vulnerability

Please **do not open a public issue**: it would disclose the vulnerability before it is fixed.

Report it privately from the **Security** tab of the repository:
[Report a vulnerability](https://github.com/abdellahjebar/paraphe/security/advisories/new). Please include:

- what is affected (backend, web interface, reviewer link, release file) and the version;
- how to reproduce it;
- the possible impact (data exposed, evidence altered, account taken over...).

## What happens next

Paraphe is maintained by one developer: the times below are commitments made in good faith, not a contract.

| Step | Target |
|---|---|
| Acknowledgement | 7 days |
| First assessment (confirmed or not, severity) | 14 days |
| Fix of a confirmed high or critical vulnerability | As soon as possible, in a patch release |

The person who reported the vulnerability is kept informed, and credited in the security advisory if they wish.

## Supported versions

Only the **latest published minor version** receives security fixes (see the
[releases](https://github.com/abdellahjebar/paraphe/releases)). Paraphe is not deployed publicly yet.

## Scope

- In scope: the code of this repository (backend, web interface), its API contract, its configuration and its release
  files.
- Out of scope: the dependencies themselves (report to their authors; Dependabot alerts us to their known
  vulnerabilities), volumetric denial of service, social engineering.

## Already in place

- The threats, protections and the test that proves each one: [docs/security.md](docs/security.md).
- CodeQL on every pull request, Dependabot alerts and security updates, secret scanning with push protection.
- GitHub Actions pinned to a commit, workflows read-only by default, bills of materials and a licence gate, provenance
  attestations on release files, immutable releases. See [ADR 0007](docs/architecture/adr/0007-work-versioning-and-release.md).
