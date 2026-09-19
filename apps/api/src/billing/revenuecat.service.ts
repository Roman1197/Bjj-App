import { Inject, Injectable, Logger } from '@nestjs/common';
import type { AccessTier } from '@bjj/shared';
import type { RevenueCatEvent } from '@bjj/shared';
import type { Prisma, SubscriptionStatus } from '@prisma/client';
import { APP_CONFIG } from '../common/config/config.module';
import type { AppConfig } from '../common/config/config.schema';
import { PrismaService } from '../common/prisma/prisma.service';
import { EntitlementsService } from '../entitlements/entitlements.service';

/**
 * Applies RevenueCat subscription events to our own tables. RevenueCat validates receipts
 * with Apple/Google; we translate its normalized view into Subscription + Entitlement rows,
 * which are the only things the rest of the app reads.
 */
@Injectable()
export class RevenueCatService {
  private readonly logger = new Logger(RevenueCatService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly entitlements: EntitlementsService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  async handle(payload: RevenueCatEvent): Promise<{ applied: boolean }> {
    const event = payload.event;

    // Idempotency first: stores retry webhooks, and a double-applied RENEWAL would
    // silently extend a subscription for free.
    const alreadyProcessed = await this.prisma.processedEvent
      .create({
        data: { provider: 'revenuecat', eventId: event.id, type: event.type },
        select: { id: true },
      })
      .then(() => false)
      .catch(() => true);

    if (alreadyProcessed) {
      this.logger.log(`Duplicate RevenueCat event ${event.id} ignored`);
      return { applied: false };
    }

    if (event.type === 'TEST') return { applied: false };

    const userId = event.app_user_id;
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (!user) {
      // Anonymous RevenueCat ids appear when the app purchases before logging in.
      // Log loudly — this is lost revenue attribution, not a harmless miss.
      this.logger.error(`RevenueCat event ${event.id} for unknown app_user_id ${userId}`);
      return { applied: false };
    }

    const tier = this.tierFor(event.entitlement_ids ?? []);
    const status = this.statusFor(event.type);
    const periodStart = new Date(event.purchased_at_ms ?? Date.now());
    const periodEnd = event.expiration_at_ms
      ? new Date(event.expiration_at_ms)
      : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const graceEnd = event.grace_period_expiration_at_ms
      ? new Date(event.grace_period_expiration_at_ms)
      : null;

    const product = await this.upsertProduct(event.product_id ?? 'unknown_sku', tier);

    if (event.type === 'NON_RENEWING_PURCHASE') {
      await this.applyOneOffPurchase({ userId, product, event, tier });
    } else {
      await this.applySubscription({
        userId,
        productId: product.id,
        event,
        status,
        periodStart,
        periodEnd,
        graceEnd,
        tier,
      });
    }

    await this.entitlements.invalidate(userId);
    await this.prisma.auditLog.create({
      data: {
        action: `billing.revenuecat.${event.type.toLowerCase()}`,
        subject: `user:${userId}`,
        metadata: {
          eventId: event.id,
          productId: event.product_id ?? null,
          tier,
          store: event.store ?? null,
        } satisfies Prisma.InputJsonObject,
      },
    });

    return { applied: true };
  }

  private async applySubscription(args: {
    userId: string;
    productId: string;
    event: RevenueCatEvent['event'];
    status: SubscriptionStatus;
    periodStart: Date;
    periodEnd: Date;
    graceEnd: Date | null;
    tier: AccessTier;
  }): Promise<void> {
    const { userId, productId, event, status, periodStart, periodEnd, graceEnd, tier } = args;
    const providerSubscriptionId = event.transaction_id ?? `${event.app_user_id}:${event.product_id}`;

    await this.prisma.subscription.upsert({
      where: { providerSubscriptionId },
      create: {
        userId,
        productId,
        provider: event.store?.toLowerCase() ?? 'app_store',
        providerSubscriptionId,
        status,
        currentPeriodStart: periodStart,
        currentPeriodEnd: periodEnd,
        gracePeriodEndsAt: graceEnd,
        cancelAtPeriodEnd: event.type === 'CANCELLATION',
        canceledAt: event.type === 'CANCELLATION' ? new Date() : null,
      },
      update: {
        status,
        currentPeriodStart: periodStart,
        currentPeriodEnd: periodEnd,
        gracePeriodEndsAt: graceEnd,
        cancelAtPeriodEnd: event.type === 'CANCELLATION',
        canceledAt: event.type === 'CANCELLATION' ? new Date() : null,
      },
    });

    // A cancellation is not an immediate downgrade: the user paid through periodEnd.
    // EXPIRATION is what actually ends access.
    const entitlementExpiry = graceEnd ?? periodEnd;
    const revoke = event.type === 'EXPIRATION';

    await this.prisma.entitlement.deleteMany({
      where: { userId, source: 'SUBSCRIPTION', programId: null },
    });

    if (!revoke && tier !== 'FREE') {
      await this.prisma.entitlement.create({
        data: {
          userId,
          tier,
          source: 'SUBSCRIPTION',
          sourceRef: providerSubscriptionId,
          startsAt: periodStart,
          expiresAt: entitlementExpiry,
        },
      });
    }
  }

  private async applyOneOffPurchase(args: {
    userId: string;
    product: { id: string; grantsTier: AccessTier };
    event: RevenueCatEvent['event'];
    tier: AccessTier;
  }): Promise<void> {
    const { userId, product, event } = args;
    const providerPurchaseId = event.transaction_id ?? `${event.id}`;

    // One-off purchases (a single coach's program) unlock that program forever.
    const program = await this.prisma.program.findFirst({
      where: { standaloneProductId: product.id },
      select: { id: true, accessTier: true },
    });

    await this.prisma.purchase.upsert({
      where: { providerPurchaseId },
      create: {
        userId,
        productId: product.id,
        provider: event.store?.toLowerCase() ?? 'app_store',
        providerPurchaseId,
        amountCents: Math.round((event.price_in_purchased_currency ?? 0) * 100),
        currency: (event.currency ?? 'EUR').slice(0, 3).toUpperCase(),
      },
      update: {},
    });

    await this.prisma.entitlement.create({
      data: {
        userId,
        tier: program?.accessTier ?? product.grantsTier,
        source: 'PURCHASE',
        programId: program?.id ?? null,
        sourceRef: providerPurchaseId,
        expiresAt: null, // perpetual
      },
    });
  }

  /** Keep a row for every SKU we see so revenue reporting isn't full of nulls. */
  private upsertProduct(sku: string, tier: AccessTier) {
    return this.prisma.product.upsert({
      where: { sku },
      create: {
        sku,
        kind: 'SUBSCRIPTION',
        name: sku,
        grantsTier: tier === 'FREE' ? 'PRO' : tier,
      },
      update: {},
      select: { id: true, grantsTier: true },
    });
  }

  private tierFor(entitlementIds: string[]): AccessTier {
    if (entitlementIds.includes(this.config.REVENUECAT_ELITE_ENTITLEMENT)) return 'ELITE';
    if (entitlementIds.includes(this.config.REVENUECAT_PRO_ENTITLEMENT)) return 'PRO';
    return 'FREE';
  }

  private statusFor(type: RevenueCatEvent['event']['type']): SubscriptionStatus {
    switch (type) {
      case 'INITIAL_PURCHASE':
      case 'RENEWAL':
      case 'UNCANCELLATION':
      case 'PRODUCT_CHANGE':
      case 'TRANSFER':
        return 'ACTIVE';
      case 'BILLING_ISSUE':
        return 'GRACE_PERIOD';
      case 'CANCELLATION':
      case 'SUBSCRIPTION_PAUSED':
        return 'CANCELED';
      case 'EXPIRATION':
        return 'EXPIRED';
      default:
        return 'ACTIVE';
    }
  }
}
