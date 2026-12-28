# PATHFINDER Admin Dashboard — backend connection and test status

## Implemented in this update

- PostgreSQL pool now fails fast when `DATABASE_URL` is absent, uses TLS certificate verification by default, bounds pool size and connection timeouts, and logs idle-client errors without exposing connection credentials.
- Added `GET /api/v1/health/live` and `GET /api/v1/health/ready`; readiness runs `SELECT 1` against PostgreSQL.
- Administrator authorization now requires a valid PATHFINDER access JWT, a non-expired `administrator` role assignment, and the `publications.manage` permission.
- Live Supabase migration seeds the `administrator` role, its `publications.manage` permission and the role-permission link. It does **not** assign the role to a user.
- Fixed the live `finance.transactions` purpose constraint to permit `publication`, which the publication checkout workflow writes.
- Signed private Storage uploads are now constructed with the signed token exactly once. The API checks MIME type, file extension and declared size (50 MiB publication / 5 MiB cover). The dashboard uploads covers and shows private, expiring cover previews.
- Sales totals are grouped by currency. Publishing a paid non-NGN item is blocked until a matching payment route is enabled.
- The dashboard has an API-origin field for local or separately hosted frontend/API setups. It stores only the non-secret API origin in local storage.

## Live Supabase changes applied and verified

Project: `pathfinder-platform` (`xskakpuegnysymbefdmv`)

- Migration `pathfinder_publication_payment_purpose_and_admin_role` is present in migration history.
- `finance.transactions.transactions_purpose_check` now includes `publication`.
- `identity.roles` contains `administrator`.
- `identity.permissions` contains `publications.manage` and the role-permission mapping exists.
- There are currently **zero active administrator assignments**. No account has been granted privileged access.
- The private publication and profile-photo Storage buckets remain private.

## Verification completed in this environment

- Admin dashboard static checks: 9/9 passed.
- Existing membership/payment static checks: 15/15 passed.
- TypeScript transpile/syntax check: 28 source files, zero syntax diagnostics.
- Admin dashboard inline JavaScript: `node --check` passed.
- Live Supabase SQL verification: publication purpose constraint and administrator permission seed verified.

## Not yet verified — release blockers

A full API build and end-to-end admin journey have **not** been completed. `npm install` timed out in this environment, so the NestJS production build could not run. There is no Railway project visible to the connected Railway integration, and no GitHub repository/source deployment is connected. Supabase database credentials and the service-role key have not been configured in a backend host. The live database currently has zero active administrator assignments and the earlier schema inventory returned zero users. Consequently, no real administrator can sign in yet, and no real upload, publication write, or sales query has been exercised through the API.

## Required server-side variables

Set these in the backend host's secret/environment manager only. Never put them in the website, PWA, source control, or chat:

- `DATABASE_URL` — PostgreSQL connection string copied from Supabase Dashboard → Connect; use TLS. It must authenticate as the backend's privileged database role, never `anon` or `authenticated`.
- `SUPABASE_URL` — `https://xskakpuegnysymbefdmv.supabase.co`.
- `SUPABASE_SERVICE_ROLE_KEY` — Supabase server-side service-role secret; never expose it to the browser.
- `JWT_ACCESS_SECRET` — random secret of at least 32 characters.
- `OTP_HMAC_SECRET` — independent random secret of at least 32 characters.
- `OUTBOX_ENCRYPTION_KEY` — base64-encoded 32-byte key.
- `CORS_ORIGINS` — exact website origin(s), comma-separated; do not use wildcard origins with credentials.
- `PUBLICATIONS_STORAGE_BUCKET=pathfinder-publications`.
- `PROFILE_PHOTOS_STORAGE_BUCKET=pathfinder-profile-photos`.

`DB_SSL` defaults to `true`; do not disable it in production. Set `PORT` from the host's assigned port.

## Local test sequence once dependencies and secrets are configured

1. `npm ci` (or `npm install` until a lockfile is committed), then `npm run build`.
2. Start the API and verify `/api/v1/health/live` and `/api/v1/health/ready`.
3. Create a normal PATHFINDER account through registration, phone verification and PIN setup.
4. Have an authorised project owner run `ADMIN_BOOTSTRAP_PHONE=+... node scripts/grant-publications-administrator.js` in a trusted backend environment. The script requires an active account with a verified matching phone and assigns the capability transactionally. Do not expose role assignment in the public API.
5. Sign in through `admin.html`; verify non-admin receives HTTP 403 on every `/publications/admin/*` route.
6. As the administrator, upload a PDF and cover, save a draft, publish it, unpublish it, and verify private cover preview URLs expire.
7. Complete a Paystack sandbox purchase after sandbox credentials are configured; verify webhook signature, independent transaction verification, paid entitlement and sales totals.
8. Verify a member can download only a free title or a title they purchased; verify an unauthorised member cannot download paid files.

Production deployment remains blocked until the API is deployed with the required secrets, a verified administrator is provisioned, and the complete test sequence passes.
