import { Module } from '@nestjs/common';
import { BillingWebhookController } from './billing.controller';
import { OfferingsController } from './offerings.controller';
import { RevenueCatService } from './revenuecat.service';

@Module({
  controllers: [BillingWebhookController, OfferingsController],
  providers: [RevenueCatService],
})
export class BillingModule {}
