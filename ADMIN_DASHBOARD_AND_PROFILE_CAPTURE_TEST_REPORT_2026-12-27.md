# PATHFINDER Admin Dashboard and Registration Profile Capture — Test Report

Date: 2026-12-27

## Implemented in source

- Publications administration API: overview, sales listing, signed upload URL, create/update draft or published title, publish/unpublish.
- Server-side administrator authorization: valid PATHFINDER JWT plus an active `administrator` role assignment in `identity.user_roles`.
- Browser dashboard: phone/PIN login, upload PDF/EPUB, optional cover image, free/paid price entry, draft/publish, publication status, sales and purchase table.
- Service-worker cache policy updated to exclude API/authenticated responses and the admin/profile setup pages.
- First-login profile setup page: optional camera capture, explicit photo consent, optional geolocation permission, explicit location consent, approximate coordinate rounding, profile submission.
- Private profile-photo storage bucket and profile metadata/consent fields.

## Live Supabase changes verified

- Migration `pathfinder_profile_photo_and_location_consent` applied successfully.
- `membership.profiles` contains profile photo object key, photo consent timestamp, coarse latitude/longitude, location consent timestamp and precision fields.
- `pathfinder-profile-photos` bucket exists, private, 5 MiB, JPG/PNG/WEBP only.
- `pathfinder-publications` bucket remains private, 50 MiB, now accepts PDF, EPUB and JPG/PNG/WEBP cover images.
- No profile photos, GPS coordinates or publication files were uploaded as part of this work.

## Checks completed

- Existing membership/payment static checks: 15/15 passed.
- Admin dashboard JavaScript syntax: passed.
- Profile setup JavaScript syntax: passed.
- HTML section balance: passed for both pages.

## Not yet verified / production blockers

- NestJS compile and integration tests were not run because project dependencies are not installed in the working package; `tsc` reports missing NestJS, class-validator and Node type packages. The earlier npm install timed out.
- No live API deployment was performed. Live grant inspection showed the `digital` tables are currently granted only to `postgres` and Supabase `service_role`; the `finance.transactions`/`webhook_events` tables likewise have no `pathfinder_runtime` grants. The example `DATABASE_URL` uses `pathfinder_app`, so it must not be assumed to have the privileges required by these server-only routes. Before deployment, configure and verify a dedicated private backend database access strategy for these server-only tables, without exposing credentials to the browser or weakening RLS. This is a confirmed deployment blocker.
- No administrator account was created or assigned. The dashboard correctly denies members without an active `administrator` role.
- Signed upload, image object verification, signed download, Paystack sandbox and full first-login onboarding flows still require end-to-end tests against the deployed API and configured secrets.
- The public site authentication flow still needs to route a newly activated member to `profile-setup.html` automatically after first login.
- The dashboard currently supports NGN checkout only because the current Paystack route is NGN-only.

Do not describe this release as production-ready until the above integration tests pass.
