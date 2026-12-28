# PATHFINDER deployment and live-test checklist

## Gate 0 — access and infrastructure
- [ ] Confirm domain ownership and DNS access.
- [ ] Confirm hosting provider/project and authorized deployment access.
- [ ] Provision staging and production environments.
- [ ] Provision PostgreSQL 16+ and a separate migration-owner role.
- [ ] Store all secrets in a managed secret store; rotate any exposed credentials.
- [ ] Confirm data residency, privacy notice, retention and incident-response requirements.

## Gate 1 — backend build and database
- [x] Local migration filename/order check (8 migrations).
- [x] Local membership static workflow/security checks (13 checks).
- [ ] Install dependencies from package lock (lockfile not currently included; generate and review it).
- [ ] Run NestJS compile, lint and unit tests.
- [ ] Apply migrations to staging PostgreSQL.
- [ ] Test RLS as anonymous, member, counsellor, finance and administrator roles.
- [ ] Test transaction rollback, OTP expiry/replay/attempt limits, PIN setup/recovery and rate limits.
- [ ] Test encrypted outbox processing, retries, idempotency and audit logging.

## Gate 2 — frontend and integration
- [x] PWA manifest and service-worker source included.
- [ ] Serve on HTTPS and verify install prompt / Android installation.
- [ ] Verify app-shell caching and offline reopen after first successful load.
- [ ] Connect registration, login, member profile and membership status to API.
- [ ] Confirm phone number is required and normalized to E.164.
- [ ] Confirm first successful login requires profile completion before member-only access.
- [ ] Verify all public forms, contact links, navigation, responsive layouts and accessibility.
- [ ] Ensure demo-only PIN/AI/assessment areas are not represented as live services.

## Gate 3 — external providers
- [ ] Select payment provider and complete merchant onboarding. Paystack code exists, but no merchant account is currently available to the project owner.
- [ ] Run payment sandbox tests for successful, failed, cancelled, duplicate and mismatched-amount callbacks.
- [ ] Verify signatures using raw request body and independently verify transaction status server-side.
- [ ] If WhatsApp is used, configure Meta Business credentials, approved templates and webhook verification; test delivery and retries.
- [ ] Confirm email/SMS fallback and account recovery routes if required.

## Gate 4 — safety, security and launch approval
- [ ] Independent security review / penetration test.
- [ ] Privacy and safeguarding review; establish consent, confidentiality limits, child protection and crisis escalation.
- [ ] Verify professional credentials and country-specific scope before publishing provider listings.
- [ ] Validate any assessment instruments and clinical scoring with qualified oversight before activation.
- [ ] Test backup/restore, monitoring, incident response and administrator audit trails.
- [ ] Complete end-to-end acceptance with test accounts and no real client data.
- [ ] Obtain owner sign-off on staging.
- [ ] Deploy production, verify TLS, domain, health checks, monitoring and live user journeys.

## Current status
Only the two local static checks are marked passed. No live database, payment, WhatsApp, full end-to-end or production deployment test has been claimed in this handover.


## Additional release gates — administrator dashboard

- [ ] Configure backend-only `DATABASE_URL` with TLS, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `JWT_ACCESS_SECRET`, `OTP_HMAC_SECRET`, `OUTBOX_ENCRYPTION_KEY`, and exact `CORS_ORIGINS` in the hosting provider's secret manager.
- [ ] Confirm `/api/v1/health/ready` returns HTTP 200 from the deployed API.
- [ ] Provision an administrator only after verified phone registration and active account status, using `scripts/grant-publications-administrator.js` in a trusted environment.
- [ ] Verify non-administrator requests receive HTTP 403 for all `/api/v1/publications/admin/*` endpoints.
- [ ] Test private signed upload, cover preview, draft save, publish/unpublish, sales query and entitlement-gated download.
- [ ] Complete Paystack sandbox payment and webhook verification before enabling paid publication checkout.
- [ ] Run a full NestJS production build and integration test suite before production release.
