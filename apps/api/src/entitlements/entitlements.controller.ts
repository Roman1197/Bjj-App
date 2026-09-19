import { Controller, Get } from '@nestjs/common';
import type { EntitlementSummary } from '@bjj/shared';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/types';
import { EntitlementsService } from './entitlements.service';

@Controller('me/entitlements')
export class EntitlementsController {
  constructor(private readonly entitlements: EntitlementsService) {}

  /** The app calls this after any purchase and on cold start to unlock its UI. */
  @Get()
  get(@CurrentUser() user: AuthenticatedUser): Promise<EntitlementSummary> {
    return this.entitlements.summarize(user.id);
  }
}
