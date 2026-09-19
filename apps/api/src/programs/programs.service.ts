import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { tierAtLeast, type Page, type ProgramListItem } from '@bjj/shared';
import { buildPage, cursorArgs, takeWithProbe } from '../common/pagination';
import { PrismaService } from '../common/prisma/prisma.service';
import { isPlayable, unlocksAt, visibleProgramWhere } from '../entitlements/content-access';
import { EntitlementsService } from '../entitlements/entitlements.service';

@Injectable()
export class ProgramsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly entitlements: EntitlementsService,
  ) {}

  async list(
    query: { cursor?: string; limit: number; academyId?: string },
    userId: string | null,
  ): Promise<Page<ProgramListItem>> {
    const summary = userId
      ? await this.entitlements.summarize(userId)
      : { tier: 'FREE' as const, unlockedProgramIds: [] as string[] };
    const now = new Date();

    const where: Prisma.ProgramWhereInput = {
      ...visibleProgramWhere(summary.tier, now),
      ...(query.academyId ? { academyId: query.academyId } : {}),
    };

    const rows = await this.prisma.program.findMany({
      where,
      orderBy: [{ id: 'desc' }],
      take: takeWithProbe(query.limit),
      ...cursorArgs(query.cursor),
      select: {
        id: true,
        slug: true,
        title: true,
        subtitle: true,
        coverUrl: true,
        level: true,
        ruleset: true,
        accessTier: true,
        publishedAt: true,
        earlyAccessFrom: true,
        earlyAccessTier: true,
        author: { select: { id: true, profile: { select: { displayName: true } } } },
        _count: { select: { modules: true } },
      },
    });

    const page = buildPage(rows, query.limit);
    return {
      nextCursor: page.nextCursor,
      items: page.items.map((p) => ({
        id: p.id,
        slug: p.slug,
        title: p.title,
        subtitle: p.subtitle,
        coverUrl: p.coverUrl,
        level: p.level,
        ruleset: p.ruleset,
        accessTier: p.accessTier,
        moduleCount: p._count.modules,
        coach: p.author?.profile?.displayName ?? null,
        isUnlocked:
          isPlayable(p, summary.tier, now) || summary.unlockedProgramIds.includes(p.id),
        unlocksAt: unlocksAt(p, summary.tier, now),
      })),
    };
  }

  /**
   * Detail is always readable for a visible program — the curriculum IS the sales pitch.
   * Individual lessons carry `isUnlocked`, and only unlocked ones yield a playback ticket.
   */
  async detail(slug: string, userId: string | null) {
    const summary = userId
      ? await this.entitlements.summarize(userId)
      : { tier: 'FREE' as const, unlockedProgramIds: [] as string[] };
    const now = new Date();

    const program = await this.prisma.program.findFirst({
      where: { slug, ...visibleProgramWhere(summary.tier, now) },
      select: {
        id: true,
        slug: true,
        title: true,
        subtitle: true,
        description: true,
        coverUrl: true,
        level: true,
        ruleset: true,
        accessTier: true,
        publishedAt: true,
        earlyAccessFrom: true,
        earlyAccessTier: true,
        standaloneProduct: { select: { sku: true } },
        author: {
          select: { id: true, profile: { select: { displayName: true, avatarUrl: true } } },
        },
        modules: {
          orderBy: { sortOrder: 'asc' },
          select: {
            id: true,
            title: true,
            summary: true,
            lessons: {
              orderBy: { sortOrder: 'asc' },
              select: {
                id: true,
                title: true,
                notes: true,
                drillReps: true,
                drillMinutes: true,
                isPreview: true,
                videoId: true,
                video: { select: { durationSeconds: true, thumbnailUrl: true } },
                technique: { select: { slug: true, name: true, type: true } },
              },
            },
          },
        },
      },
    });

    if (!program) throw new NotFoundException('Program not found');

    const programUnlocked =
      tierAtLeast(summary.tier, program.accessTier) ||
      summary.unlockedProgramIds.includes(program.id);

    const enrollment = userId
      ? await this.prisma.enrollment.findUnique({
          where: { userId_programId: { userId, programId: program.id } },
          select: { startedAt: true, completedAt: true, lastLessonId: true },
        })
      : null;

    const completedLessonIds = userId
      ? new Set(
          (
            await this.prisma.lessonProgress.findMany({
              where: { userId, completedAt: { not: null }, lesson: { module: { programId: program.id } } },
              select: { lessonId: true },
            })
          ).map((p) => p.lessonId),
        )
      : new Set<string>();

    return {
      id: program.id,
      slug: program.slug,
      title: program.title,
      subtitle: program.subtitle,
      description: program.description,
      coverUrl: program.coverUrl,
      level: program.level,
      ruleset: program.ruleset,
      accessTier: program.accessTier,
      isUnlocked: programUnlocked,
      unlocksAt: unlocksAt(program, summary.tier, now),
      standaloneSku: program.standaloneProduct?.sku ?? null,
      coach: program.author
        ? {
            id: program.author.id,
            displayName: program.author.profile?.displayName ?? 'Coach',
            avatarUrl: program.author.profile?.avatarUrl ?? null,
          }
        : null,
      enrollment,
      modules: program.modules.map((m) => ({
        id: m.id,
        title: m.title,
        summary: m.summary,
        lessons: m.lessons.map((l) => ({
          id: l.id,
          title: l.title,
          drillReps: l.drillReps,
          drillMinutes: l.drillMinutes,
          durationSeconds: l.video?.durationSeconds ?? null,
          thumbnailUrl: l.video?.thumbnailUrl ?? null,
          technique: l.technique,
          videoId: l.videoId,
          isUnlocked: programUnlocked || l.isPreview,
          // Coaching notes are part of what's being sold; don't leak them on locked lessons.
          notes: programUnlocked || l.isPreview ? l.notes : null,
          isCompleted: completedLessonIds.has(l.id),
        })),
      })),
    };
  }

  async enroll(programId: string, userId: string) {
    const program = await this.prisma.program.findUnique({
      where: { id: programId },
      select: { id: true, accessTier: true, status: true },
    });
    if (!program || program.status !== 'PUBLISHED') throw new NotFoundException('Program not found');

    const allowed = await this.entitlements.canAccessProgram(userId, program.id, program.accessTier);
    if (!allowed) {
      throw new ForbiddenException({
        message: 'Upgrade required',
        code: 'UPGRADE_REQUIRED',
        requiredTier: program.accessTier,
      });
    }

    return this.prisma.enrollment.upsert({
      where: { userId_programId: { userId, programId } },
      create: { userId, programId },
      update: {},
      select: { id: true, startedAt: true },
    });
  }
}
