# PATHFINDER release gates — staging before production

## Known blockers from the source handover

1. **Missing migration source:** `0009_pathfinder_rls_server_only_hardening` is recorded in the existing Supabase migration history but is absent from the supplied source archive. Restore the exact original SQL and reconcile its checksum before fresh-database provisioning. Do not fabricate a replacement or renumber later migrations.
2. **Dependency lockfile:** `api/package-lock.json` is not included. Generate and review it, then commit it before reproducible CI or deployment.
3. **Backend runtime build:** dependencies have not been installed in the source handover environment; a clean NestJS build and unit suite remain outstanding.
4. **Database/RLS:** migrations, grants, RLS and role isolation must be tested against a disposable/staging PostgreSQL database using the actual least-privilege runtime role.
5. **Authentication/member journey:** verify E.164 phone registration, single-use OTP, PIN setup/login/recovery, first-login profile completion, policy acceptance and member-only gates end to end.
6. **Payment:** no Paystack merchant credentials were supplied. Keep checkout disabled. Test successful, failed, cancelled, duplicate, invalid-signature and amount/currency mismatch events before enabling.
7. **WhatsApp:** requires Meta Business credentials, approved templates, webhook verification, delivery status reconciliation, retry/idempotency and opt-out/fallback tests.
8. **Frontend/API:** frontend membership, profile, publications and admin flows must be connected to the deployed API; preview-only PIN, AI and assessment interfaces must not imply live capability.
9. **Operations/security:** verify HTTPS, CORS, secrets, backups/restore, monitoring, rate limits, audit logs, privacy notice, retention, incident response, accessibility and safeguarding.
10. **Acceptance:** run test-account browser E2E on staging, obtain owner sign-off, then promote to production.

## Verified source-level checks from this review

- Membership/payment static guardrails: 15 checks passed.
- Administrator/publications static guardrails: 9 checks passed.
- Migration sequence check: **FAILS** because migration 0009 is missing from the package. This is a known source completeness blocker, not a reason to skip the migration.
- Dependency installation and NestJS build: not run in this review.
- Database, payment, WhatsApp and browser E2E: not verified in this review.
