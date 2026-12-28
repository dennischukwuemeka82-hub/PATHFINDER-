export interface CheckoutRequest {
  email: string;
  amountMinor: number;
  currency: string;
  reference: string;
  callbackUrl?: string;
  metadata: Record<string, string>;
}

export interface CheckoutResult {
  reference: string;
  checkoutUrl: string;
  accessCode?: string;
}

export interface VerifiedPayment {
  reference: string;
  status: 'success' | 'failed' | 'pending';
  amountMinor: number;
  currency: string;
  providerTransactionId?: string;
}

/** Provider boundary: membership code must depend on this contract, never a gateway SDK/API. */
export interface PaymentProvider {
  readonly key: string;
  initializeCheckout(input: CheckoutRequest): Promise<CheckoutResult>;
  verifyWebhookSignature(signature: string, rawBody: Buffer): boolean;
  isSuccessfulWebhook(body: any): boolean;
  getWebhookReference(body: any): string | null;
  getWebhookEventId(body: any): string;
  verifyTransaction(reference: string): Promise<VerifiedPayment>;
}
