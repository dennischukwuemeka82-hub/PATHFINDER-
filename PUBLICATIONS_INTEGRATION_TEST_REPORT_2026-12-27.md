# PATHFINDER Publications Integration Test Report — 27 December 2026

## Passed
- Live Supabase: `digital.publications` and `digital.purchases` exist.
- Both digital tables have RLS enabled and FORCE RLS.
- Private Storage bucket `pathfinder-publications` exists; `public=false`; 50 MiB object limit; PDF and EPUB allowed.
- Database currently contains zero publications and zero purchases (no publication file was supplied for publishing).
- 15 existing membership/payment static guardrail checks pass.
- Website HTML structure and all inline JavaScript syntax checks pass.
- Publication UI catalogue, checkout and library route references pass static checks.
- Payment webhook publication-entitlement branch and NestJS module registration pass static checks.

## Not yet verified / release blockers
- Full NestJS TypeScript build not run: dependency installation did not complete within the available execution window.
- Existing migration checker reports the pre-existing local source archive gap at migration `0009`; the live Supabase migration history confirms migration `0009_pathfinder_rls_server_only_hardening` was applied before migration 0010. The migration source file is absent from this source archive and should be restored to make the archive fully reproducible.
- Paystack sandbox checkout/webhook E2E not run; merchant test credentials are not configured.
- Private Storage signed-download E2E not run; backend `SUPABASE_SERVICE_ROLE_KEY` is not configured in this runtime.
- Frontend authentication is still a preview; the publications UI expects an authenticated JWT under `pf_access_token`.
- No publication assets or catalogue records have been uploaded. Admin publishing interface, preview-page signing, receipt delivery, refund/reversal handling and malware scanning remain to be completed before launch.

## Production decision
Database structures and private storage are live. The publications feature is integrated in source but is not production-ready until the release blockers above are addressed and a full purchase/download test passes.
