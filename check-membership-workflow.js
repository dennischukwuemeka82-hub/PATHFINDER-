const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const checks=[
 ['registration uses E.164 and transaction-local identity context',/normalizePhone\(input\.phone\)/.test(read('apps/api/src/modules/auth/auth.service.ts')) && /withUser\(userId/.test(read('apps/api/src/modules/auth/auth.service.ts'))],
 ['OTP verification uses a single-use database function',/consume_membership_otp/.test(read('apps/api/src/modules/auth/auth.service.ts'))],
 ['PIN setup is one-time and database-atomic',/complete_pin_setup/.test(read('apps/api/src/modules/auth/auth.service.ts'))],
 ['PIN hashes use Argon2',/argon2\.hash\(pin\)/.test(read('apps/api/src/modules/auth/auth.service.ts'))],
 ['login uses a narrow credential lookup function',/identity\.lookup_pin/.test(read('apps/api/src/modules/auth/auth.service.ts'))],
 ['profile endpoint has JWT guard',/UseGuards\(JwtAuthGuard\)/.test(read('apps/api/src/modules/membership/membership.controller.ts'))],
 ['profile requires terms acceptance',/acceptGuidelines/.test(read('apps/api/src/modules/membership/membership.service.ts')) && /acceptPrivacy/.test(read('apps/api/src/modules/membership/membership.service.ts'))],
 ['payment provider contract isolates gateway operations',/interface PaymentProvider/.test(read('apps/api/src/modules/payments/payment-provider.interface.ts')) && /initializeCheckout/.test(read('apps/api/src/modules/payments/payment-provider.interface.ts'))],
 ['Paystack signature checks exact raw body',/update\(rawBody\)/.test(read('apps/api/src/modules/payments/paystack.provider.ts'))],
 ['Paystack transaction is independently verified',/api\.paystack\.co\/transaction\/verify/.test(read('apps/api/src/modules/payments/paystack.provider.ts'))],
 ['country and currency payment routing is configurable',/PAYMENT_ROUTING_JSON/.test(read('apps/api/src/modules/payments/payments.service.ts')) && /providerFor\(/.test(read('apps/api/src/modules/payments/payments.service.ts'))],
 ['webhook checks amount and currency',/amount_minor/.test(read('apps/api/src/modules/payments/payments.service.ts')) && /currency/.test(read('apps/api/src/modules/payments/payments.service.ts'))],
 ['activation code is queued encrypted',/encryptForOutbox/.test(read('apps/api/src/modules/payments/payments.service.ts')) && /membership\.activation_code_delivery/.test(read('apps/api/src/modules/payments/payments.service.ts'))],
 ['database bootstrap functions are explicitly granted',/GRANT EXECUTE ON FUNCTION identity\.complete_pin_setup/.test(read('database/migrations/0005_auth_bootstrap_functions.sql'))],
 ['security-definer functions use a dedicated non-login BYPASSRLS owner',/CREATE ROLE pathfinder_auth_definer NOLOGIN BYPASSRLS/.test(read('database/migrations/0005_auth_bootstrap_functions.sql')) && /ALTER FUNCTION membership\.payment_checkout_details\(uuid\) OWNER TO pathfinder_auth_definer/.test(read('database/migrations/0006_payment_bootstrap_function.sql'))]
];
let failed=0; for(const [name,ok] of checks){console.log(`${ok?'PASS':'FAIL'} ${name}`);if(!ok)failed++;}
if(failed)process.exit(1); console.log(`Static membership workflow checks passed: ${checks.length}`);
