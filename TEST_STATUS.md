# Test status – v0.3

- Migration naming/sequence check: PASSED locally with `node scripts/check-migrations.js` (8 ordered migrations).
- Membership workflow static guardrail checks: PASSED locally (13 checks) with `node scripts/check-membership-workflow.js`.
- OpenAPI 3.1 YAML parse: PASSED locally (28 paths).
- PostgreSQL migration execution: NOT RUN in this environment; requires a PostgreSQL 16+ instance and dedicated migration-owner credentials.
- NestJS compilation/unit tests: NOT RUN; dependency installation and database configuration are required.
- Paystack sandbox: NOT RUN; requires merchant test credentials and a reachable callback URL.
- WhatsApp delivery: NOT RUN; worker code is present, but Meta Business credentials, approved template names and a live provider callback test are not configured.
- End-to-end membership acceptance: NOT PASSED. Do not invite public applicants until database/RLS integration tests, provider sandbox tests and security review pass.
