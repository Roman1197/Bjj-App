import { z } from 'zod';
import { AccessTier } from './enums.js';

export interface EntitlementSummary {
  tier: AccessTier;
  expiresAt: string | null;
  inGracePeriod: boolean;
  unlockedProgramIds: string[];
  source: 'SUBSCRIPTION' | 'PURCHASE' | 'ACADEMY_SEAT' | 'STAFF_GRANT' | 'PROMO' | 'NONE';
}

export interface OfferingView {
  productSku: string;
  name: string;
  description: string | null;
  grantsTier: AccessTier;
  prices: Array<{
    platform: 'app_store' | 'play_store' | 'stripe';
    platformPriceId: string;
    amountCents: number;
    currency: string;
    interval: 'month' | 'year' | null;
  }>;
}

/**
 * RevenueCat webhook envelope (only the fields we act on).
 * Treated as untrusted input: the request is signature/secret-checked first, then parsed.
 */
export const revenueCatEventSchema = z.object({
  api_version: z.string().optional(),
  event: z.object({
    id: z.string().min(1),
    type: z.enum([
      'INITIAL_PURCHASE',
      'RENEWAL',
      'PRODUCT_CHANGE',
      'CANCELLATION',
      'UNCANCELLATION',
      'NON_RENEWING_PURCHASE',
      'SUBSCRIPTION_PAUSED',
      'EXPIRATION',
      'BILLING_ISSUE',
      'TRANSFER',
      'TEST',
    ]),
    app_user_id: z.string().min(1),
    original_app_user_id: z.string().optional(),
    product_id: z.string().optional(),
    entitlement_ids: z.array(z.string()).nullish(),
    period_type: z.string().optional(),
    purchased_at_ms: z.number().optional(),
    expiration_at_ms: z.number().nullish(),
    grace_period_expiration_at_ms: z.number().nullish(),
    store: z.string().optional(),
    environment: z.string().optional(),
    transaction_id: z.string().optional(),
    price_in_purchased_currency: z.number().nullish(),
    currency: z.string().nullish(),
  }),
});
export type RevenueCatEvent = z.infer<typeof revenueCatEventSchema>;
