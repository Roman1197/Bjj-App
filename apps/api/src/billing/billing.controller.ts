import {
  BadRequestException,
  Body,
  Controller,
  Headers,
  HttpCode,
  Inject,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { timingSafeEqual } from 'node:crypto';
import { revenueCatEventSchema } from '@bjj/shared';
import { Public } from '../auth/decorators/public.decorator';
import { APP_CONFIG } from '../common/config/config.module';
import type { AppConfig } from '../common/config/config.schema';
import { RevenueCatService } from './revenuecat.service';

/**
 * Webhooks are the ONLY path that grants entitlements. They are public (the store calls them)
 * and therefore verified by shared secret / signature before the body is even parsed.
 */
@Controller('billing/webhooks')
export class BillingWebhookController {
  constructor(
    private readonly revenueCat: RevenueCatService,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  @Public()
  @Post('revenuecat')
  @HttpCode(200)
  async revenuecat(
    @Headers('authorization') authorization: string | undefined,
    @Body() rawBody: unknown,
  ): Promise<{ received: boolean; applied: boolean }> {
    this.assertSharedSecret(authorization);

    const parsed = revenueCatEventSchema.safeParse(rawBody);
    if (!parsed.success) {
      // Return 400 so RevenueCat surfaces it in its dashboard instead of retrying forever.
      throw new BadRequestException('Unrecognized webhook payload');
    }

    const { applied } = await this.revenueCat.handle(parsed.data);
    return { received: true, applied };
  }

  private assertSharedSecret(authorization: string | undefined): void {
    const expected = this.config.REVENUECAT_WEBHOOK_SECRET;
    if (!expected) throw new UnauthorizedException('Webhook not configured');

    const provided = authorization ?? '';
    const a = Buffer.from(provided);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new UnauthorizedException('Invalid webhook credentials');
    }
  }
}
