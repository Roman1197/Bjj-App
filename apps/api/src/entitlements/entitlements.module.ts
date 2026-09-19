import { Global, Module } from '@nestjs/common';
import { EntitlementGuard } from './entitlement.guard';
import { EntitlementsController } from './entitlements.controller';
import { EntitlementsService } from './entitlements.service';

/** Global: nearly every feature module needs to ask "what can this user open?". */
@Global()
@Module({
  controllers: [EntitlementsController],
  providers: [EntitlementsService, EntitlementGuard],
  exports: [EntitlementsService, EntitlementGuard],
})
export class EntitlementsModule {}
