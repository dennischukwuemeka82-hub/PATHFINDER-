# PATHFINDER integration status — 27 December 2026

## Completed on connected Supabase project
- Project `pathfinder-platform` is ACTIVE_HEALTHY (PostgreSQL 17, eu-west-2).
- Migrations 0001–0010 are recorded.
- All 20 PATHFINDER tables across identity, membership, finance and operations have RLS enabled and FORCE ROW LEVEL SECURITY.
- Both identity helper functions now have fixed `search_path=pg_catalog`.
- Removed one duplicate partial index from `operations.outbox_events`.
- Added eight foreign-key supporting indexes.
- Verified the changes with SQL inspection and Supabase issue checks.

## Remaining integration gates
- The four RLS-enabled/no-policy tables are intentionally server-only: finance.transactions, finance.webhook_events, operations.audit_events and operations.outbox_events. Do not add client-facing policies to these tables; the API/worker must access them through a tightly controlled server credential.
- The API source is present but has not yet been deployed or connected to the production frontend. The current HTML contains demonstration-only membership/contact/AI elements.
- Runtime registration, OTP delivery, PIN login, profile completion, payment webhook, WhatsApp delivery and full browser end-to-end tests remain NOT VERIFIED.
- Paystack merchant credentials and WhatsApp Cloud API credentials/template approvals are required for live provider tests. Do not place secrets in frontend code.
- No production domain/hosting configuration has been supplied.

## Security note
The API must be the only component allowed to connect using the privileged database credential. Never expose DATABASE_URL, service-role keys, or webhook secrets to browser code. The `app.user_id` session setting is safe only when set by trusted server code after independently validating the caller's signed access token; do not let clients connect directly and set it themselves.

## Current status
Database hardening: COMPLETE. Application/backend integration: IN PROGRESS. Payment/WhatsApp live tests: BLOCKED on provider credentials. Production launch: NOT READY.


## Payment architecture update
- Provider-neutral payment adapter contract added; Paystack is the first adapter.
- Provider routing supports country/currency overrides via `PAYMENT_ROUTING_JSON`, with `PAYMENT_PROVIDER` fallback.
- Shared payment confirmation and membership activation remain independent of gateway-specific API payloads.
- No database migration required; existing finance transaction columns already store provider identity and normalized transaction facts.
- Live Paystack checkout/webhook testing remains blocked until PATHFINDER has an activated Paystack merchant account and backend secrets.

## Digital publications store update
- Added `digital.publications` and `digital.purchases`; migration 0011 applied to the live Supabase project.
- Created private `pathfinder-publications` Supabase Storage bucket, restricted to PDF/EPUB and 50 MiB per object; migration 0012 applied.
- Added public catalogue/detail, authenticated Paystack checkout, purchase library and signed download API routes.
- Added payment webhook branch to unlock publication purchases after server-side gateway verification; membership activation remains a separate flow.
- Added catalogue and buyer-library integration to the PATHFINDER website source.
- No publication records/files have been uploaded yet. Catalogue correctly remains empty until PATHFINDER supplies authorised publication files and metadata.
- Frontend authentication is not yet live in the static preview; library UI expects the JWT under `pf_access_token`. Full frontend authentication handoff, backend build and Paystack sandbox E2E remain release gates.
