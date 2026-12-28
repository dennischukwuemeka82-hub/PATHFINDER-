# PATHFINDER Developer Implementation Backlog
Version 1.0 | 27 December 2026

## Delivery rules
- Use separate development, staging and production environments.
- All database changes must be versioned migrations.
- All API contracts must be reviewed and published through OpenAPI.
- Never use real client data in development or staging.
- Never expose clinical notes, assessment responses or identifiable counselling information to community, advertising or general analytics modules.
- Use synthetic fixtures and automated tests.
- Do not launch regulated services in a country until local professional, privacy, safeguarding and emergency requirements are approved.

## Epic 1 — Repository and engineering foundation
- [ ] Create monorepo or coordinated repositories for web, API, shared contracts and infrastructure.
- [ ] Configure TypeScript, linting, formatting, dependency scanning and secret scanning.
- [ ] Configure CI checks for build, unit tests, integration tests and migration validation.
- [ ] Establish dev/staging/production configuration and secret management.
- [ ] Configure OpenAPI generation and API compatibility checks.
- [ ] Add structured logs, correlation IDs and error monitoring.

Acceptance: a clean deployment to development is repeatable from version control; secrets are not committed.

## Epic 2 — PostgreSQL and data governance
- [ ] Apply schema migrations from `pathfinder_schema.sql` in a disposable test database.
- [ ] Review indexes, constraints, data types and deletion policies.
- [ ] Add production database roles with least privilege.
- [ ] Add row-level security or equivalent service-level enforcement for sensitive data.
- [ ] Implement audit events for sensitive reads, writes, exports and permission changes.
- [ ] Configure encrypted backups and point-in-time recovery.
- [ ] Document retention, correction, export and deletion workflows.
- [ ] Add seed data for roles, permissions, membership categories and five community rooms.
- [ ] Add migration rollback and restore rehearsal.

Acceptance: automated tests prove cross-user and cross-role data isolation.

## Epic 3 — Identity and membership
- [ ] Implement E.164 phone normalization and uniqueness.
- [ ] Implement phone verification and abuse/rate limiting.
- [ ] Implement membership application and category selection.
- [ ] Integrate payment-confirmation event before token issuance.
- [ ] Generate cryptographically secure, single-use, expiring tokens; store only hashes.
- [ ] Implement WhatsApp delivery adapter and SMS/email fallback.
- [ ] Implement token verification and short-lived setup challenge.
- [ ] Implement Argon2id PIN hashing, login throttling and session revocation.
- [ ] Enforce mandatory profile completion before member-only routes.
- [ ] Implement consent and community-guideline version records.

Acceptance: end-to-end test proves an unpaid application cannot receive an activation token or active membership.

## Epic 4 — Finance
- [ ] Implement provider adapter interface.
- [ ] Implement payment initialization and idempotency.
- [ ] Verify webhook signatures and provider-side transaction status.
- [ ] Validate amount, currency, provider reference and transaction state.
- [ ] Deduplicate webhook event IDs.
- [ ] Implement receipts, refunds, donation campaigns and ledger reconciliation.
- [ ] Add finance role restrictions and audit trails.

Acceptance: duplicate, delayed, forged and out-of-order webhooks cannot create duplicate credits or membership activations.

## Epic 5 — Clinical and professional services
- [ ] Implement professional onboarding and credential evidence review.
- [ ] Implement country-specific scope and eligibility checks.
- [ ] Implement client intake, consent and appointment requests.
- [ ] Implement case assignment and supervisor permissions.
- [ ] Encrypt clinical notes and assessment responses using managed keys.
- [ ] Implement video-provider adapter and private meeting rooms.
- [ ] Implement referral workflow and crisis escalation procedures.
- [ ] Validate screening instruments, versions, scoring and clinical governance.
- [ ] Implement access audit and emergency access ("break glass") with mandatory reason and review.

Acceptance: a counsellor cannot retrieve an unassigned case; finance and community roles cannot access clinical content.

## Epic 6 — Community and AI
- [ ] Seed five approved discussion categories.
- [ ] Implement public read access and member-only contribution.
- [ ] Implement posts, comments, replies, reactions and bookmarks.
- [ ] Implement report, block, moderation queue and appeal process.
- [ ] Implement verified-professional badge workflow.
- [ ] Implement AI gateway with data minimisation, safety controls and human handover.
- [ ] Separate AI Community Guide from AI Counsellor permissions and knowledge sources.
- [ ] Implement crisis and safeguarding escalation.
- [ ] Prevent clinical record ingestion into community AI by default.

Acceptance: public users cannot post; members cannot bypass moderation; AI cannot access clinical records without a separately approved, consented workflow.

## Epic 7 — Directory, learning and operations
- [ ] Implement country/service search and directory listing lifecycle.
- [ ] Distinguish identity checks from regulator/credential verification.
- [ ] Implement Academy courses, enrolment and completion records.
- [ ] Implement volunteer applications and assignments.
- [ ] Implement notifications and retry queue.
- [ ] Implement governance records, complaints and incident workflows.
- [ ] Implement ethical ad controls; prohibit targeting based on clinical or assessment data.

Acceptance: directory and professional badges display only verified status supported by review evidence.

## Epic 8 — Social impact
- [ ] Define indicator dictionary, numerator/denominator and counting rules.
- [ ] Build aggregate-only reporting pipeline.
- [ ] Add period, country, programme and demographic breakdowns only where privacy thresholds permit.
- [ ] Suppress small cells and prevent re-identification.
- [ ] Add review/approval workflow for public reports.
- [ ] Implement annual report export and methodology notes.

Acceptance: public dashboard cannot reveal an individual participant or a small identifiable group.

## Epic 9 — Security, quality and launch
- [ ] Threat model and data-flow review.
- [ ] SAST, dependency and container scanning.
- [ ] DAST and penetration test by independent assessor.
- [ ] Test OWASP access-control, injection, XSS, CSRF and session risks.
- [ ] Test payment webhook replay and idempotency.
- [ ] Test privacy, consent, data export and deletion.
- [ ] Test accessibility against WCAG 2.2 AA.
- [ ] Test mobile, low-bandwidth and offline behaviour.
- [ ] Load test critical flows.
- [ ] Restore database and object-storage backups.
- [ ] Complete country-by-country legal, clinical and safeguarding readiness review.
- [ ] Sign off operational runbooks, incident response and support coverage.

Acceptance: no unresolved critical/high security findings; all launch gates signed off by accountable owners.

## Initial delivery order
1. Foundation and PostgreSQL migrations.
2. Identity, membership and finance.
3. Professional verification and counselling.
4. Community, directory and AI.
5. Academy, volunteers, governance and impact.
6. Independent security testing and staged launch.

## Required owners
Assign named accountable owners before sprint planning:
- Product owner
- Technical lead
- Backend/database engineer
- Frontend/PWA engineer
- Security/privacy lead
- Clinical governance lead
- Finance/integration engineer
- QA/test engineer
- Operations/hosting owner

## Production blockers
The SQL and API contract are engineering baselines, not production certification. Before production, review country-specific legal basis, consent, retention, clinical governance, encryption/key management, data residency, payment provider eligibility, WhatsApp template approval and emergency referral pathways.
