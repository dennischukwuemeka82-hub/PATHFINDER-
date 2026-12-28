PATHFINDER – THE LIVING COMPASS
COMPLETE INTEGRATED PROJECT HANDOVER
Build inventory date: 27 December 2026

PURPOSE
This archive consolidates the latest available PATHFINDER public website/PWA source, expanded platform preview, membership backend v0.3, database migrations, API/engineering specification, and interactive membership journey demonstration into one handover package.

WHAT IS INCLUDED
01_Web_PWA/
  Global_Directory_Expanded_Platform/ contains the current expanded mobile-first website/PWA source, app icon, hero image, manifest and service worker.
  Global_Directory_Expanded_Platform.zip is the original source archive.
  Community_Expanded_Platform_Alternative.zip is retained as an alternative build.
02_Backend/
  PATHFINDER_Backend_v0_3/ contains the latest membership backend source, eight ordered database migrations, API documentation, environment template, and local static-check scripts.
  Previous_Backend_v0_2/ is retained for historical comparison only; v0.3 is the current backend candidate.
03_Engineering/
  Database_API_Engineering_Spec_v1/ contains the SQL schema, OpenAPI specification, developer backlog and engineering notes.
04_Demos/
  Membership journey demo and earlier project archives are included as reference material.
05_Deployment/
  Deployment checklist and test report.

LOCAL CHECKS RUN FOR THIS HANDOVER
- Migration sequence check: PASS (8 ordered migrations).
- Membership workflow static checks: PASS (13 checks covering E.164 phone handling, transactional identity context, single-use OTP, one-time PIN setup, Argon2 hashing, guarded profile, terms acceptance, Paystack webhook signature/verification/amount/currency checks, encrypted activation-code queue, and database function grants/ownership).
- PWA manifest syntax and required assets: checked during packaging.
- Archive integrity: checked after ZIP creation.

IMPORTANT STATUS – NOT YET LIVE / NOT PRODUCTION-READY
This is a consolidated source handover, not proof of a live deployment. The website currently contains preview/specification sections for several services. The PWA shell can be served over HTTPS and installed after deployment, but secure member services require the backend and database to be connected.
The backend's own TEST_STATUS.md records these as pending: PostgreSQL 16+ migration execution and RLS integration tests; dependency installation and NestJS build/unit tests; payment sandbox and callback tests; WhatsApp/Meta Business delivery; full end-to-end membership acceptance; security review.

ACCOUNT / PROVIDER DEPENDENCIES
- The user has not established a Paystack merchant account. Paystack integration code is present, but live or sandbox payment tests require an active merchant test account and credentials. Do not enable public paid membership until the provider is configured and verified.
- WhatsApp delivery requires Meta Business credentials, approved message templates and a verified callback/webhook.
- Deployment requires a domain/DNS and HTTPS host, production PostgreSQL, secure environment secrets, and authorized access to the hosting/database accounts. No credentials are included in this archive.
- The sample APP_PUBLIC_URL is a configuration placeholder and is not evidence that the domain is registered or deployed.

SECURITY / SAFEGUARDING
Do not put real client counselling records, medical information, passwords, PINs, API keys or production secrets in the preview or source repository. Do not invite public applicants or collect sensitive counselling information until access control, privacy, safeguarding, retention, incident response and human escalation procedures have been implemented and reviewed. Assessment cards are not validated clinical tests; AI preview is not a live counselling service or emergency service.

NEXT EXECUTION SEQUENCE
1. Choose and authorize hosting, domain and production database.
2. Configure secrets in the hosting provider's secret manager (never in source files).
3. Install dependencies; compile and test the NestJS backend.
4. Execute migrations against a staging PostgreSQL instance and test RLS/roles.
5. Connect the website membership journey to the API and verify all workflows.
6. Configure a payment provider after merchant onboarding; run sandbox and webhook tests.
7. Configure Meta WhatsApp Business templates and delivery tests if WhatsApp is retained.
8. Complete security, privacy, safeguarding, accessibility, backup/restore and end-to-end acceptance testing.
9. Deploy staging, obtain owner acceptance, then deploy production and verify the live URL.

BRAND
Preserve PATHFINDER – The Living Compass, deep navy / gold / white identity and the guiding principle:
“Be concerned, get involved; let's build a better and more desirable society.”
