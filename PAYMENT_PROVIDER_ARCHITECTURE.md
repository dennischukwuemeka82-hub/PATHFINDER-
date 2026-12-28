# PATHFINDER Payment Provider Architecture

## Decision
Paystack is the launch provider. Membership applications, membership categories, approved fee catalogue rows and membership activation remain provider-neutral. Payment gateway operations are isolated behind `PaymentProvider`.

## Current flow
1. API loads the payable amount and currency from `membership.payment_checkout_details`; the client cannot set or override the amount.
2. `PaymentsService` selects a provider using `PAYMENT_ROUTING_JSON` key `COUNTRY:CURRENCY`, falling back to `PAYMENT_PROVIDER` (default `paystack`).
3. The selected adapter creates checkout. The finance transaction stores the provider key, provider reference, amount, currency, application and checkout URL.
4. A provider-specific webhook route verifies the signature. The adapter re-queries the provider API and returns a normalized payment result.
5. The shared payment service compares amount, currency and reference, then performs one idempotent membership activation workflow and queues the WhatsApp activation code.

## Add another provider later
Implement `PaymentProvider` in a new adapter, register it in `PaymentsModule` and the `PaymentsService` provider map, add its webhook signature header/route handling, then set country/currency routing. No membership table or membership activation change is required. Provider credentials remain server-side environment variables.

## Configuration
- `PAYMENT_PROVIDER=paystack`
- `PAYMENT_ROUTING_JSON={"NG:NGN":"paystack"}` (optional overrides)
- `PAYSTACK_SECRET_KEY` and Paystack webhook configuration are required for live Paystack processing.

## Database impact
No schema migration is required for this adapter boundary. Existing `finance.transactions.provider`, `provider_reference`, `amount_minor`, `currency`, `status`, and `application_id` fields already persist the gateway-independent transaction facts. Existing membership fee and membership records are unchanged.

## Production gates
Before live payments: complete Paystack merchant activation, set secrets only in the backend host, configure the exact webhook URL, test signature rejection and duplicate webhook delivery, verify transaction amount/currency/reference, and run a complete test-mode membership activation. Do not use a browser-exposed secret key.
