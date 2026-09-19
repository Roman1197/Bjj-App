import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { tierAtLeast, type AccessTier } from '@bjj/shared';
import type { RequestWithUser } from '../auth/types';
import { EntitlementsService } from './entitlements.service';
import { REQUIRED_TIER_KEY } from './requires-tier.decorator';

@Injectable()
export class EntitlementGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly entitlements: EntitlementsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<AccessTier>(REQUIRED_TIER_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required || required === 'FREE') return true;

    const user = context.switchToHttp().getRequest<RequestWithUser>().user;
    if (!user) throw new ForbiddenException('Sign in to access this');

    const tier = await this.entitlements.effectiveTier(user.id);
    if (!tierAtLeast(tier, required)) {
      // A structured body lets the app open the right paywall instead of a generic error.
      throw new ForbiddenException({
        message: 'Upgrade required',
        code: 'UPGRADE_REQUIRED',
        requiredTier: required,
        currentTier: tier,
      });
    }
    return true;
  }
}
