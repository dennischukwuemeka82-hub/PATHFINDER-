# PATHFINDER – The Living Compass | Backend foundation v0.2

This is a backend engineering foundation, not a production-ready deployment. It carries forward the v1 PostgreSQL baseline and expands it into a versioned migration set, API contract, and NestJS module structure.

## Included
- PostgreSQL migrations: `0001_initial_schema.sql` (baseline tables), `0002_row_level_security.sql` (fail-closed RLS baseline), `0003_runtime_grants_and_indexes.sql` (least-privilege grants/indexes).
- Expanded OpenAPI 3.1 contract covering authentication, membership, payments, counselling, community, directory, academy, administration and impact.
- NestJS/TypeScript service skeleton and initial authentication/membership service code.
- Provider adapter boundaries for Paystack and WhatsApp; provider credentials are environment variables, never source constants.
- Community and counselling route foundations and service taxonomy.

## Important implementation status
| Area | Status | Release condition |
|---|---|---|
| Schema baseline | Draft migrations | Apply and test against clean PostgreSQL 16+ and upgrade database |
| RLS | Fail-closed starting policies | Complete case-assignment, moderation, public-read views and auth bootstrap policies; test with non-owner runtime role |
| OpenAPI | Expanded contract baseline | Validate with OpenAPI tooling and align every response/error schema to implementation |
| Authentication | Partial code | Finish auth bootstrap/RLS, rate limits, session persistence/revocation, recovery, MFA policy, integration tests |
| Membership | Partial | Implement payment-gated activation, profile completion, agreements, category pricing and member entitlements |
| Payments | Adapter placeholder | Implement provider checkout, signature verification, event idempotency, provider-side transaction lookup, amount/currency/reference matching and atomic activation |
| WhatsApp | Adapter placeholder | Implement Meta Cloud API, approved templates, encrypted outbox worker, delivery reconciliation, opt-out/fallback |
| Counselling | Service taxonomy only | Add consent, assignment, case/appointment workflows, KMS envelope encryption, clinical RLS and country-specific safeguarding |
| Community | Public category endpoint only | Add moderation workflow, member gates, abuse reporting, safeguarding, anti-spam and tested public visibility rules |

## Critical safety notes
1. Do not connect real clients or accept live payments with this scaffold.
2. The current `verify-phone` flow expects an activation token that must only be minted after a verified payment event. The payment webhook is intentionally not implemented yet, so the end-to-end membership journey is not complete.
3. The current RLS migration deliberately leaves clinical and community tables inaccessible to the general runtime role. Do not weaken this to make endpoints work. Add assignment-aware and moderation-aware policies first.
4. Authentication is not production complete: login/session handling, registration bootstrap under RLS, rate limiting, lockout, recovery, device/session revocation, CSRF strategy, and comprehensive tests remain required. Do not expose these routes publicly until completed.
5. The WhatsApp notification worker and encrypted outbox delivery are not implemented. Do not send activation secrets in API responses, logs, analytics or plaintext queues.
6. Clinical notes and identifiers require envelope encryption with a managed KMS/HSM, key rotation, access audit and retention/legal review. No encryption keys belong in source control or PostgreSQL.
7. No assessment in this platform is a diagnosis. Crisis pathways, professional scope, informed consent and human escalation must be reviewed for each launch jurisdiction.

## Local setup
1. Provision PostgreSQL 16+ and a dedicated migration-owner role. Never run migrations as the application runtime role.
2. Apply migrations in numeric order using a migration runner and record checksums in a migration ledger. The included filename checker is not a SQL engine.
3. Create a dedicated login role, grant it membership in `pathfinder_runtime`, and ensure it is not table owner, superuser or `BYPASSRLS`.
4. Configure `.env` from `.env.example` using a secret manager. Generate independent high-entropy secrets.
5. `npm install`, `npm run build`, `npm test`.
6. Run integration tests against a disposable PostgreSQL instance using the exact runtime role; verify RLS and migration rollback/restore procedures.

## Architecture conventions
- Modular monolith initially; separate identity, membership, finance, clinical, community, directory, learning, operations and impact domains.
- `identity.users.id` is the internal UUID. Verified E.164 phone is a unique login/contact identifier, not the database primary key.
- Payment state changes must be idempotent and server-verified. Client redirects are never proof of payment.
- Public community content and private counselling records remain separate domains and authorisation paths.
- Profile completion and agreement acceptance are gates before member-only participation.


## Membership workflow milestone (v0.3)
See `docs/MEMBERSHIP_MILESTONE.md` and migrations `0004`–`0008`. The payment adapter now initializes Paystack checkout, validates webhook signatures over raw bytes, re-verifies successful charges directly with Paystack, and queues an encrypted activation-code event. The profile endpoint is JWT-protected and requires policy acceptance. This is still a development milestone, not production launch approval; see `docs/TEST_STATUS.md`.

The v0.3 milestone now includes migration 0004–0008, database-backed single-use activation/PIN setup functions, Paystack checkout and webhook re-verification, and a configurable Meta WhatsApp Cloud API outbox worker. See `docs/MEMBERSHIP_MILESTONE.md` and `docs/TEST_STATUS.md` for setup and explicit test boundaries.


## Admin dashboard backend status
See `docs/ADMIN_DASHBOARD_BACKEND_CONNECTION_AND_TESTING.md` for the current live database changes, environment configuration, verification results and production release blockers.
