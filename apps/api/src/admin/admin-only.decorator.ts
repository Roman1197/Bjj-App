import { applyDecorators, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';

/**
 * Platform admins only. The admin site makes many small requests while someone edits, so it
 * gets a wider rate limit than the app's default; the role check still runs on every call.
 */
export function AdminOnly(): ClassDecorator & MethodDecorator {
  return applyDecorators(
    Roles('ADMIN'),
    UseGuards(RolesGuard),
    Throttle({ default: { limit: 5000, ttl: 900_000 } }),
  );
}
