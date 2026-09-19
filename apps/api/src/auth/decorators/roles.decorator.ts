import { SetMetadata } from '@nestjs/common';
import type { PlatformRole } from '@bjj/shared';

export const ROLES_KEY = 'platformRoles';

export const Roles = (...roles: PlatformRole[]) => SetMetadata(ROLES_KEY, roles);
