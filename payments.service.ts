import { BadRequestException, Injectable, NotFoundException, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { DatabaseService } from '../../common/database.module';
import { generateOtp, hashToken } from '../../common/security';
import { encryptForOutbox } from '../../common/crypto';
import { PaystackProvider } from './paystack.provider';
import { PaymentProvider } from './payment-provider.interface';

@Injectable()
export class PaymentsService {
  private readonly providers: ReadonlyMap<string, PaymentProvider>;

  constructor(private readonly db: DatabaseService, paystack: PaystackProvider) {
    // Add a new adapter here and register its key; membership and finance tables remain unchanged.
    this.providers = new Map<string, PaymentProvider>([[paystack.key, paystack]]);
  }

  private providerFor(countryCode: string, currency: string): PaymentProvider {
    const country = String(countryCode || '').trim().toUpperCase();
    const money = String(currency || '').trim().toUpperCase();
    let routing: Record<string, string> = {};
    try {
      routing = process.env.PAYMENT_ROUTING_JSON ? JSON.parse(process.env.PAYMENT_ROUTING_JSON) : {};
    } catch {
      throw new ServiceUnavailableException('Payment routing configuration is invalid');
    }
    const key = routing[`${country}:${money}`] || process.env.PAYMENT_PROVIDER || 'paystack';
    const provider = this.providers.get(String(key).toLowerCase());
    if (!provider) throw new ServiceUnavailableException(`No enabled payment provider is configured for ${country}/${money}`);
    return provider;
  }

  async initialize(input: { applicationId: string; email?: string }) {
    const app = await this.db.query('SELECT * FROM membership.payment_checkout_details($1)', [input.applicationId]);
    if (!app.rowCount) throw new NotFoundException('Application or approved membership fee not found');
    const row = app.rows[0];
    if (!input.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) throw new BadRequestException('A valid payer email is required by the payment provider');

    const provider = this.providerFor(row.country_code, row.currency);
    const reference = `PF-${row.id}`;
    const existing = await this.db.query(`SELECT checkout_url,provider_reference,status FROM finance.transactions
      WHERE application_id=$1 AND provider=$2 AND purpose='membership' AND status IN ('initiated','pending') ORDER BY created_at DESC LIMIT 1`, [row.id, provider.key]);
    if (existing.rowCount && existing.rows[0].checkout_url) {
      return { provider: provider.key, reference: existing.rows[0].provider_reference, checkoutUrl: existing.rows[0].checkout_url, status: existing.rows[0].status };
    }

    const checkout = await provider.initializeCheckout({
      email: input.email,
      amountMinor: Number(row.amount_minor),
      currency: String(row.currency).trim().toUpperCase(),
      reference,
      callbackUrl: process.env.PAYMENT_CALLBACK_URL || process.env.PAYSTACK_CALLBACK_URL || undefined,
      metadata: { application_id: String(row.id), user_id: String(row.user_id), purpose: 'membership' },
    });
    await this.db.query(`INSERT INTO finance.transactions(user_id,purpose,provider,provider_reference,amount_minor,currency,status,idempotency_key,application_id,checkout_url,provider_access_code)
      VALUES($1,'membership',$2,$3,$4,$5,'pending',$6,$7,$8,$9)
      ON CONFLICT(provider,provider_reference) DO NOTHING`,
      [row.user_id, provider.key, checkout.reference, row.amount_minor, row.currency, `membership:${row.id}:${provider.key}:${checkout.reference}`, row.id, checkout.checkoutUrl, checkout.accessCode || null]);
    return { provider: provider.key, reference: checkout.reference, checkoutUrl: checkout.checkoutUrl, status: 'pending' };
  }

  async handleWebhook(providerKey: string, signature: string, rawBody: Buffer | undefined, body: any) {
    const provider = this.providers.get(String(providerKey || '').toLowerCase());
    if (!provider) throw new NotFoundException('Payment provider is not enabled');
    if (!rawBody || !signature) throw new UnauthorizedException('Webhook signature could not be validated');
    let signatureValid = false;
    try { signatureValid = provider.verifyWebhookSignature(signature, rawBody); } catch { signatureValid = false; }
    if (!signatureValid) throw new UnauthorizedException('Invalid payment webhook signature');
    if (!provider.isSuccessfulWebhook(body)) return { received: true, processed: false };

    const ref = provider.getWebhookReference(body);
    if (!ref) return { received: true, processed: false };
    const tx = await this.db.query(`SELECT t.*,t.user_id AS app_user_id
      FROM finance.transactions t
      WHERE t.provider=$1 AND t.provider_reference=$2 AND t.purpose IN ('membership','publication')`, [provider.key, ref]);
    if (!tx.rowCount) throw new NotFoundException('Payment reference is not recognised');
    const payment = tx.rows[0];
    if (payment.status === 'succeeded') return { received: true, processed: true, duplicate: true };

    // A signed webhook is only a notification. The gateway API is the source of truth.
    const verified = await provider.verifyTransaction(ref);
    if (verified.status !== 'success' || verified.reference !== ref ||
        verified.amountMinor !== Number(payment.amount_minor) ||
        verified.currency !== String(payment.currency).trim().toUpperCase()) {
      throw new BadRequestException('Provider verification did not match the expected payment');
    }

    const client = await this.db.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(`INSERT INTO finance.webhook_events(provider,provider_event_id,event_type,signature_verified,processed_at)
        VALUES($1,$2,'payment.succeeded',true,now()) ON CONFLICT(provider,provider_event_id) DO NOTHING`, [provider.key, provider.getWebhookEventId(body)]);
      await client.query("SELECT set_config('app.user_id',$1,true),set_config('app.actor_role','payment_webhook',true)",[payment.user_id]);
      const locked = await client.query(`SELECT status,application_id,user_id FROM finance.transactions WHERE id=$1 FOR UPDATE`, [payment.id]);
      if (locked.rows[0]?.status !== 'succeeded') {
        await client.query(`UPDATE finance.transactions SET status='succeeded',confirmed_at=now() WHERE id=$1`, [payment.id]);
        if (payment.purpose === 'publication') {
          await client.query(`UPDATE digital.purchases SET status='paid',purchased_at=now() WHERE transaction_id=$1 AND status<>'paid'`, [payment.id]);
          await client.query('COMMIT');
          return { received: true, processed: true, provider: provider.key, purchase: 'publication_unlocked' };
        }
        await client.query(`UPDATE membership.applications SET status='payment_confirmed',updated_at=now() WHERE id=$1 AND status='awaiting_payment'`, [payment.application_id]);
        const otp = generateOtp();
        await client.query(`INSERT INTO identity.one_time_tokens(user_id,purpose,token_hash,channel,expires_at)
          VALUES($1,'membership_activation',$2,'whatsapp',now()+make_interval(secs=>$3))`,
          [payment.app_user_id, hashToken(otp), Number(process.env.OTP_TTL_SECONDS || 600)]);
        const phone = await client.query(`SELECT normalized_value FROM identity.user_contacts WHERE user_id=$1 AND contact_type='phone'`, [payment.app_user_id]);
        if (phone.rowCount) {
          const sealed = encryptForOutbox(JSON.stringify({ to: phone.rows[0].normalized_value, template: 'membership_activation_code', code: otp }));
          await client.query(`INSERT INTO operations.outbox_events(event_type,aggregate_type,aggregate_id,payload)
            VALUES('membership.activation_code_delivery','user',$1,$2::jsonb)`, [payment.app_user_id, JSON.stringify(sealed)]);
        }
      }
      await client.query('COMMIT');
    } catch (e) { await client.query('ROLLBACK'); throw e; }
    finally { client.release(); }
    return { received: true, processed: true, provider: provider.key, membershipActivation: 'verification_code_queued' };
  }
}
