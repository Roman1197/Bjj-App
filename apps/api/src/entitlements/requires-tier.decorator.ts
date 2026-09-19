import { SetMetadata } from '@nestjs/common';
import type { AccessTier } from '@bjj/shared';

export const REQUIRED_TIER_KEY = 'requiredTier';

/**
 * Declarative gate for whole endpoints (offline downloads, live Q&A, coach analytics).
 * Per-item gating uses ContentAccess helpers instead, because the required tier is data.
 */
export const RequiresTier = (tier: AccessTier) => SetMetadata(REQUIRED_TIER_KEY, tier);
