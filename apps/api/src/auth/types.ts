import type { PlatformRole } from '@bjj/shared';

/** What `@CurrentUser()` hands a controller. Deliberately minimal — no entitlement data. */
export interface AuthenticatedUser {
  id: string;
  role: PlatformRole;
  jti: string;
}

export interface RequestWithUser {
  user?: AuthenticatedUser;
  headers: Record<string, string | string[] | undefined>;
  ip?: string;
}
