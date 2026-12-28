import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'crypto';
import { CheckoutRequest, CheckoutResult, PaymentProvider, VerifiedPayment } from './payment-provider.interface';

@Injectable()
export class PaystackProvider implements PaymentProvider {
  readonly key = 'paystack';

  private secret(): string {
    const secret = process.env.PAYSTACK_SECRET_KEY;
    if (!secret) throw new ServiceUnavailableException('Paystack is not configured');
    return secret;
  }

  async initializeCheckout(input: CheckoutRequest): Promise<CheckoutResult> {
    const response = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.secret()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: input.email,
        amount: String(input.amountMinor),
        currency: input.currency,
        reference: input.reference,
        callback_url: input.callbackUrl,
        metadata: input.metadata,
      }),
    });
    const payload: any = await response.json().catch(() => null);
    if (!response.ok || !payload?.status || !payload?.data?.authorization_url) {
      throw new ServiceUnavailableException('Paystack checkout could not be initialized');
    }
    return {
      reference: String(payload.data.reference || input.reference),
      checkoutUrl: String(payload.data.authorization_url),
      accessCode: payload.data.access_code ? String(payload.data.access_code) : undefined,
    };
  }

  verifyWebhookSignature(signature: string, rawBody: Buffer): boolean {
    const expected = createHmac('sha512', this.secret()).update(rawBody).digest('hex');
    const supplied = Buffer.from(signature, 'utf8');
    const calculated = Buffer.from(expected, 'utf8');
    return supplied.length === calculated.length && timingSafeEqual(supplied, calculated);
  }

  isSuccessfulWebhook(body: any): boolean {
    return body?.event === 'charge.success' && Boolean(body?.data?.reference);
  }

  getWebhookReference(body: any): string | null {
    return body?.data?.reference ? String(body.data.reference) : null;
  }

  getWebhookEventId(body: any): string {
    return String(body?.data?.id || body?.data?.reference || 'unknown');
  }

  async verifyTransaction(reference: string): Promise<VerifiedPayment> {
    const response = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: { Authorization: `Bearer ${this.secret()}` },
    });
    const payload: any = await response.json().catch(() => null);
    if (!response.ok || !payload?.status || !payload?.data) {
      throw new ServiceUnavailableException('Paystack transaction verification failed');
    }
    const data = payload.data;
    return {
      reference: String(data.reference || ''),
      status: data.status === 'success' ? 'success' : data.status === 'failed' ? 'failed' : 'pending',
      amountMinor: Number(data.amount),
      currency: String(data.currency || '').toUpperCase(),
      providerTransactionId: data.id === undefined ? undefined : String(data.id),
    };
  }
}
