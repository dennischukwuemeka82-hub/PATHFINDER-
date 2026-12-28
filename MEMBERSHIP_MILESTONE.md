# PATHFINDER Membership Workflow – v0.3 engineering milestone

## Workflow implemented in source

1. Applicant submits an E.164 phone number, country and membership category.
2. API creates a pending user and `awaiting_payment` membership application.
3. Applicant supplies a payer email at checkout (the phone number remains the primary account identifier). Payment initialization looks up an active, approved fee for the application's category/country/currency and creates a Paystack checkout session.
4. Paystack webhook signature is validated against the exact raw request body.
5. The backend independently calls Paystack's transaction verification endpoint and compares reference, amount, currency and success status.
6. A successful payment is persisted; an expiring, single-use activation code is HMAC-hashed in the token table and queued for encrypted WhatsApp delivery.
7. Applicant verifies the code and receives a separate PIN-setup token through the secure notification queue.
8. Applicant creates a private PIN. The account and membership record are activated.
9. Login issues a short-lived access token. First login is directed to complete profile.
10. Profile completion requires acceptance of the current community guidelines and privacy notice before member access is enabled.

## Required configuration

- `DATABASE_URL`, `JWT_ACCESS_SECRET`, `OTP_HMAC_SECRET`, `OUTBOX_ENCRYPTION_KEY`.
- A valid payer email at payment initialization.
- `PAYSTACK_SECRET_KEY` and a Paystack webhook configured to call `/api/v1/payments/webhooks/paystack`.
- Meta WhatsApp Cloud API credentials, configured Graph API version, and approved templates named by `WHATSAPP_ACTIVATION_TEMPLATE` and `WHATSAPP_PIN_SETUP_TEMPLATE`. Set `OUTBOX_WORKER_ENABLED=true` to run the encrypted transactional outbox worker. Template body must accept one text parameter. Provider template approval and delivery tests remain operational prerequisites.
- Board-approved fee rows in `membership.fee_catalogue`. Initial membership categories are seeded by migration 0008. No fees are seeded because amounts and currency must be formally approved; populate `membership.fee_catalogue` before enabling checkout.

## Important implementation boundary

This milestone contains the membership workflow source and migration, but it is not certified production-ready. Before production, apply and test the privileged bootstrap/verification database functions with a migration role authorised to create the dedicated non-login BYPASSRLS function owner, then verify behaviour against the deployed runtime role and RLS policies; add throttling and abuse controls; implement payment webhook reconciliation and failure/refund paths; validate the WhatsApp worker and retry policy with approved templates in a sandbox; add account recovery, refresh-token/session revocation, audit events and comprehensive integration tests. Confirm the exact fee schedule and Paystack merchant eligibility for each supported country.

Never run production migrations with the application runtime login. Apply migrations using a dedicated migration owner. The runtime login must not own tables, be superuser, or have `BYPASSRLS`.
