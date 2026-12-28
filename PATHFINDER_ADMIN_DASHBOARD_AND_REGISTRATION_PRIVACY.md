# PATHFINDER Administration Dashboard and Registration Privacy

## Publications administration

A standalone `admin.html` page is included in the web/PWA package. It calls administrator-only API routes under `/api/v1/publications/admin`. Every route requires a valid PATHFINDER JWT and an unexpired `administrator` assignment in `identity.user_roles`. The browser cannot access the database or service-role key.

Administrators can upload PDF/EPUB publication files and optional cover images to the private `pathfinder-publications` bucket using short-lived signed upload URLs, save drafts, publish/unpublish titles, edit a title by saving the same slug, view catalogue performance, and inspect recent paid/pending/refunded purchase records. Sales totals are calculated from `digital.purchases`; displayed amounts are minor currency units. The current Paystack checkout implementation supports NGN only. Other currencies may be listed but cannot be checked out until a suitable provider route is enabled.

Set `pf_api_base` in localStorage to the API origin (without `/api/v1`) when the static web app and API are served from different origins. Set the administrator access token in the dashboard. No administrator is automatically provisioned. An existing authorised platform administrator must assign the `administrator` role through a controlled, audited process.

## Registration photo and location

A profile photo is not biometric identity verification. The product must request camera permission separately, show a live preview, and require an explicit user action before taking and uploading a photo. Do not run face recognition, face matching, emotion inference, or generate face embeddings/templates. A user may skip the photo and continue registration.

Location permission is separate from camera permission. If a user opts in, request browser/device geolocation only after explaining the purpose. Store only coarse location (approximately 1 km or less precise), not raw GPS coordinates, and record consent timestamps. Location must remain optional and revocable. Never infer consent from the device's location toggle being enabled. Do not use location for eligibility, profiling, or advertising.

Migration `0013_pathfinder_profile_photo_and_location_consent.sql` is applied to the live Supabase database. It adds optional private profile fields and creates the private `pathfinder-profile-photos` bucket (5 MiB; JPG/PNG/WEBP). The profile completion API accepts a member-selected photo object and coarse coordinates only when the corresponding consent is explicit; the API verifies uploaded photo objects and stores separate consent records. The new `profile-setup.html` page requests camera and location access only after the member opts in, allows the member to skip either, and rounds coordinates to two decimal places before submission. It is designed for the existing first-login profile-completion step; the current static site still needs to route newly activated members to this page after authentication.

## Validation and remaining integration

The administrator routes are protected server-side. Before production, run NestJS build, API integration tests with an administrator and a normal member, signed upload/download tests, and Paystack sandbox tests. Confirm Supabase storage upload signed URL semantics in the deployed environment. The admin dashboard requires the live auth flow to provide a JWT. No live publication uploads or sales records are seeded.
