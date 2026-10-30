import { Injectable, NotFoundException } from '@nestjs/common';
import { z } from 'zod';
import { Belt, type MeResponse } from '@bjj/shared';
import { AppleTokensService } from '../auth/apple-tokens.service';
import { PrismaService } from '../common/prisma/prisma.service';
import { EntitlementsService } from '../entitlements/entitlements.service';

export const updateProfileSchema = z.object({
  displayName: z.string().min(2).max(60).trim().optional(),
  bio: z.string().max(500).nullish(),
  belt: Belt.optional(),
  stripes: z.number().int().min(0).max(4).optional(),
  trainingSince: z.iso.datetime().nullish(),
  weightKg: z.number().min(20).max(250).nullish(),
  prefersGi: z.boolean().optional(),
  timezone: z.string().max(64).optional(),
  locale: z.string().max(10).optional(),
});
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export const registerDeviceSchema = z.object({
  expoPushToken: z.string().min(10).max(200),
  platform: z.enum(['ios', 'android']),
  appVersion: z.string().max(20).optional(),
});

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly entitlements: EntitlementsService,
    private readonly appleTokens: AppleTokensService,
  ) {}

  async me(userId: string): Promise<MeResponse> {
    const [user, entitlement] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          role: true,
          profile: {
            select: {
              displayName: true,
              avatarUrl: true,
              belt: true,
              stripes: true,
              prefersGi: true,
              timezone: true,
            },
          },
          memberships: {
            where: { leftAt: null },
            select: {
              role: true,
              academy: { select: { id: true, name: true, slug: true } },
            },
          },
        },
      }),
      this.entitlements.summarize(userId),
    ]);

    if (!user?.profile) throw new NotFoundException('User not found');

    return {
      id: user.id,
      email: user.email,
      role: user.role,
      profile: user.profile,
      academies: user.memberships.map((m) => ({ ...m.academy, role: m.role })),
      entitlement: {
        tier: entitlement.tier,
        expiresAt: entitlement.expiresAt,
        unlockedProgramIds: entitlement.unlockedProgramIds,
      },
    };
  }

  async updateProfile(userId: string, input: UpdateProfileInput): Promise<void> {
    const { trainingSince, ...rest } = input;

    await this.prisma.profile.update({
      where: { userId },
      data: {
        ...rest,
        // null clears the date, undefined leaves it alone. A truthiness check conflated the
        // two, so an athlete could never unset a training start date they got wrong.
        ...(trainingSince === undefined
          ? {}
          : { trainingSince: trainingSince === null ? null : new Date(trainingSince) }),
      },
    });
  }

  async registerDevice(
    userId: string,
    input: z.infer<typeof registerDeviceSchema>,
  ): Promise<void> {
    // A push token can move between accounts on a shared device — reassign, never duplicate.
    await this.prisma.device.upsert({
      where: { expoPushToken: input.expoPushToken },
      create: { userId, ...input },
      update: { userId, platform: input.platform, appVersion: input.appVersion, lastSeenAt: new Date() },
    });
  }

  /**
   * Real cascading delete. Apple requires in-app account deletion for any app that creates
   * accounts, and GDPR requires it to actually delete.
   */
  async deleteAccount(userId: string): Promise<void> {
    const appleRevocation = await this.revokeAppleSignIns(userId);
    await this.prisma.$transaction([
      this.prisma.auditLog.create({
        data: {
          action: 'user.delete',
          subject: `user:${userId}`,
          ...(appleRevocation && { metadata: { appleRevocation } }),
        },
      }),
      this.prisma.user.delete({ where: { id: userId } }),
    ]);
    await this.entitlements.invalidate(userId);
  }

  /**
   * App Review requires deleting an account to revoke its Apple sign-in. Done before the delete,
   * which cascades the stored tokens away — afterwards there is nothing left to revoke with.
   * Best-effort: Apple being down must not keep someone from deleting their account, so a
   * failure is recorded in the audit log rather than thrown. Null when there was nothing to do.
   */
  private async revokeAppleSignIns(
    userId: string,
  ): Promise<{ revoked: number; failed: number; untracked: number } | null> {
    const accounts = await this.prisma.oAuthAccount.findMany({
      where: { userId, provider: 'apple' },
      select: { refreshToken: true, clientId: true },
    });
    if (accounts.length === 0) return null;

    let revoked = 0;
    let failed = 0;
    for (const { refreshToken, clientId } of accounts) {
      if (!refreshToken || !clientId) continue;
      if (await this.appleTokens.revoke({ refreshToken, clientId })) revoked++;
      else failed++;
    }
    // Signed in before the API could keep a grant (no key configured, or from Expo Go).
    const untracked = accounts.length - revoked - failed;
    return { revoked, failed, untracked };
  }

  /** GDPR data export — every table keyed to this user, as JSON. */
  async exportData(userId: string): Promise<Record<string, unknown>> {
    const [user, sessions, notes, progress, purchases] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: userId }, include: { profile: true } }),
      this.prisma.trainingSession.findMany({ where: { userId }, include: { entries: true } }),
      this.prisma.note.findMany({ where: { userId } }),
      this.prisma.lessonProgress.findMany({ where: { userId } }),
      this.prisma.purchase.findMany({ where: { userId } }),
    ]);

    return {
      exportedAt: new Date().toISOString(),
      account: user ? { ...user, passwordHash: undefined } : null,
      trainingSessions: sessions,
      notes,
      lessonProgress: progress,
      purchases,
    };
  }
}
