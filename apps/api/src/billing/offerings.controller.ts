import { Controller, Get } from '@nestjs/common';
import type { OfferingView } from '@bjj/shared';
import { Public } from '../auth/decorators/public.decorator';
import { PrismaService } from '../common/prisma/prisma.service';

@Controller('billing/offerings')
export class OfferingsController {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Server-driven paywall: prices and copy come from here, so you can run an experiment or
   * change a price without shipping an app update through review.
   */
  @Public()
  @Get()
  async list(): Promise<OfferingView[]> {
    const products = await this.prisma.product.findMany({
      where: { isActive: true },
      select: {
        sku: true,
        name: true,
        description: true,
        grantsTier: true,
        prices: {
          where: { isActive: true },
          select: {
            platform: true,
            platformPriceId: true,
            amountCents: true,
            currency: true,
            interval: true,
          },
        },
      },
      orderBy: { grantsTier: 'asc' },
    });

    return products.map((p) => ({
      productSku: p.sku,
      name: p.name,
      description: p.description,
      grantsTier: p.grantsTier,
      prices: p.prices.map((price) => ({
        platform: price.platform as OfferingView['prices'][number]['platform'],
        platformPriceId: price.platformPriceId,
        amountCents: price.amountCents,
        currency: price.currency,
        interval: price.interval as 'month' | 'year' | null,
      })),
    }));
  }
}
