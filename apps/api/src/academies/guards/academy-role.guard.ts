import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AcademyRole } from '@bjj/shared';
import type { RequestWithUser } from '../../auth/types';
import { PrismaService } from '../../common/prisma/prisma.service';

export const ACADEMY_ROLES_KEY = 'academyRoles';

/** A coach of gym A is not a coach of gym B — academy roles are always scoped to an id. */
export const AcademyRoles = (...roles: AcademyRole[]) => SetMetadata(ACADEMY_ROLES_KEY, roles);

@Injectable()
export class AcademyRoleGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<AcademyRole[]>(ACADEMY_ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required?.length) return true;

    const request = context.switchToHttp().getRequest<
      RequestWithUser & {
        params?: Record<string, string>;
        body?: Record<string, unknown>;
        method?: string;
        url?: string;
      }
    >();
    const user = request.user;
    if (!user) throw new ForbiddenException('Sign in first');

    const academyId = request.params?.academyId ?? (request.body?.academyId as string | undefined);
    if (!academyId) throw new ForbiddenException('Missing academy context');

    const membership = await this.prisma.academyMembership.findUnique({
      where: { academyId_userId: { academyId, userId: user.id } },
      select: { role: true, leftAt: true },
    });

    // Platform admins act as an owner of every academy, to support and review any gym. A
    // change they make where they are not a member is recorded, so a gym can see who did it.
    if (user.role === 'ADMIN') {
      const isMember = membership !== null && membership.leftAt === null;
      if (!isMember && request.method !== 'GET') {
        await this.prisma.auditLog.create({
          data: {
            actorId: user.id,
            action: 'admin.academy_write',
            subject: `academy:${academyId}`,
            metadata: { method: request.method ?? null, path: request.url ?? null },
          },
        });
      }
      return true;
    }

    if (!membership || membership.leftAt || !required.includes(membership.role)) {
      // Same message whether the academy doesn't exist or the user isn't in it —
      // don't confirm the existence of other gyms' ids.
      throw new ForbiddenException('Not permitted for this academy');
    }
    return true;
  }
}
