# PATHFINDER Digital Publications Library

## Implemented
- Public catalogue and publication detail endpoints.
- Authenticated checkout for paid titles through the existing Paystack provider adapter.
- Free-title access through the same ownership/download control.
- Payment webhook settlement updates publication purchase entitlement; membership activation remains separate.
- Authenticated buyer library and private, five-minute signed download links.
- Private Supabase Storage bucket `pathfinder-publications` (50 MiB object limit; PDF and EPUB MIME types).
- Website catalogue, checkout redirect and buyer-library UI wired to `/api/v1/publications`.

## API
- `GET /api/v1/publications` — published catalogue.
- `GET /api/v1/publications/:slug` — publication details.
- `POST /api/v1/publications/checkout` — JWT required; body `{ publicationId, email }`.
- `GET /api/v1/publications/my/library` — JWT required.
- `GET /api/v1/publications/:id/download` — JWT required; checks paid/free entitlement and returns a five-minute signed URL.

## Publishing a title
Upload the PDF/EPUB and optional cover/preview into the private `pathfinder-publications` bucket. Insert a row in `digital.publications` with a unique slug, title, author, description, `file_object_key`, currency, amount in minor units, and `is_published=true`. Set `is_free=true` and `price_minor=0` for free material. For paid titles, `is_free=false` and `price_minor` must be greater than zero. Use NGN for the initial Paystack rollout. Never make the bucket public or expose the Supabase service-role key in frontend code.

## Environment
Set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `PUBLICATIONS_STORAGE_BUCKET=pathfinder-publications` in the backend environment. Keep the service-role key server-side only. Set `PAYSTACK_SECRET_KEY` in the backend environment. The payment webhook remains `/api/v1/payments/webhooks/paystack`.

## Important release gates
- Existing frontend authentication must persist the JWT as `pf_access_token` in sessionStorage or localStorage for the library UI. This is a handoff point: the present static preview's login/register controls are not yet a live authentication experience.
- Paid checkout requires an activated Paystack merchant account and test/live secret keys.
- Upload at least one legally cleared publication before the catalogue displays a title.
- Verify production API CORS, HTTPS, signed-download expiry, refund/reversal handling, purchase receipt email, malware scanning, backup/restore and copyright/licence permissions before public launch.
- Currency conversion/localised charge logic is not yet applied to publications; first rollout is NGN through Paystack. The provider interface permits later gateway adapters.
- Run `npm ci`, `npm run build`, `npm run test:static`, then perform end-to-end tests with Paystack test mode before deployment.
