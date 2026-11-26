import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import {
  ContentStatus,
  type AdminListQuery,
  type AdminPage,
  type AdminPosition,
  type AdminStats,
  type AdminTag,
  type AdminTechnique,
  type AdminTechniqueInput,
  type AdminTechniqueRow,
  type PositionInput,
  type RelationInput,
  type TagInput,
} from '@bjj/shared';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuditService, isNotFound, isUniqueViolation } from './audit.service';
import { TranslationsService } from './translations.service';

const rowSelect = {
  id: true,
  slug: true,
  name: true,
  type: true,
  level: true,
  accessTier: true,
  status: true,
  updatedAt: true,
  position: { select: { id: true, name: true } },
} satisfies Prisma.TechniqueSelect;

type Row = Prisma.TechniqueGetPayload<{ select: typeof rowSelect }>;

/**
 * Publishing needs a date: the app shows content whose publishedAt has passed. Publishing
 * without one means "now"; an explicit future date schedules the release.
 */
export function publishedAtFor(
  status: string,
  requested: string | null | undefined,
  current: Date | null,
): Date | null {
  if (requested) return new Date(requested);
  if (status === 'PUBLISHED') return current ?? new Date();
  return current;
}

@Injectable()
export class AdminContentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly translations: TranslationsService,
  ) {}

  // ───────────────────────────── Overview ─────────────────────────────

  async stats(): Promise<AdminStats> {
    const [users, admins, academies, drills, positions, techniques, programs, missing] =
      await Promise.all([
        this.prisma.user.count(),
        this.prisma.user.count({ where: { role: 'ADMIN' } }),
        this.prisma.academy.count(),
        this.prisma.drill.count(),
        this.prisma.position.count(),
        this.prisma.technique.groupBy({ by: ['status'], where: { deletedAt: null }, _count: true }),
        this.prisma.program.groupBy({ by: ['status'], _count: true }),
        this.translations.missingCounts(),
      ]);
    const byStatus = (groups: Array<{ status: string; _count: number }>) =>
      Object.fromEntries(
        ContentStatus.options.map((s) => [s, groups.find((g) => g.status === s)?._count ?? 0]),
      ) as AdminStats['techniques'];
    return {
      users,
      admins,
      academies,
      drills,
      positions,
      techniques: byStatus(techniques),
      programs: byStatus(programs),
      missingTranslations: missing.missing,
      translatable: missing.total,
    };
  }

  // ───────────────────────────── Techniques ────────────────────────────

  async listTechniques(
    query: AdminListQuery & { type?: string },
  ): Promise<AdminPage<AdminTechniqueRow>> {
    const where: Prisma.TechniqueWhereInput = {
      deletedAt: null,
      ...(query.status ? { status: query.status } : {}),
      ...(query.q
        ? {
            OR: [
              { name: { contains: query.q, mode: 'insensitive' } },
              { slug: { contains: query.q, mode: 'insensitive' } },
              { aliases: { has: query.q.toLowerCase() } },
            ],
          }
        : {}),
    };
    const [total, rows] = await Promise.all([
      this.prisma.technique.count({ where }),
      this.prisma.technique.findMany({
        where,
        select: rowSelect,
        orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
    ]);
    const drills = new Set(
      (
        await this.prisma.drill.findMany({
          where: { slug: { in: rows.map((r) => r.slug) } },
          select: { slug: true },
        })
      ).map((d) => d.slug),
    );
    return {
      items: rows.map((r) => this.toRow(r, drills.has(r.slug))),
      total,
      page: query.page,
      pageSize: query.pageSize,
    };
  }

  async technique(id: string): Promise<AdminTechnique> {
    const t = await this.prisma.technique.findFirst({
      where: { id, deletedAt: null },
      select: {
        ...rowSelect,
        ruleset: true,
        summary: true,
        body: true,
        aliases: true,
        keyDetails: true,
        commonMistakes: true,
        videoId: true,
        publishedAt: true,
        earlyAccessFrom: true,
        earlyAccessTier: true,
        tags: { select: { tagId: true } },
        relatedFrom: {
          select: {
            id: true,
            kind: true,
            note: true,
            to: { select: { id: true, slug: true, name: true } },
          },
        },
      },
    });
    if (!t) throw new NotFoundException('Technique not found');
    const hasDrill = (await this.prisma.drill.count({ where: { slug: t.slug } })) > 0;
    return {
      ...this.toRow(t, hasDrill),
      ruleset: t.ruleset,
      summary: t.summary,
      body: t.body,
      aliases: t.aliases,
      keyDetails: t.keyDetails,
      commonMistakes: t.commonMistakes,
      videoId: t.videoId,
      tagIds: t.tags.map((x) => x.tagId),
      publishedAt: t.publishedAt?.toISOString() ?? null,
      earlyAccessFrom: t.earlyAccessFrom?.toISOString() ?? null,
      earlyAccessTier: t.earlyAccessTier,
      relations: t.relatedFrom.map((r) => ({ id: r.id, kind: r.kind, note: r.note, to: r.to })),
    };
  }

  async createTechnique(actorId: string, input: AdminTechniqueInput): Promise<AdminTechnique> {
    const { tagIds, ...fields } = input;
    try {
      const created = await this.prisma.technique.create({
        data: {
          ...this.techniqueFields(fields, null),
          authorId: actorId,
          tags: { create: tagIds.map((tagId) => ({ tagId })) },
        },
        select: { id: true },
      });
      await this.audit.record(actorId, 'technique.create', `technique:${created.id}`, {
        slug: input.slug,
      });
      return this.technique(created.id);
    } catch (error) {
      throw this.conflict(error, 'technique');
    }
  }

  async updateTechnique(
    actorId: string,
    id: string,
    input: AdminTechniqueInput,
  ): Promise<AdminTechnique> {
    const current = await this.prisma.technique.findFirst({
      where: { id, deletedAt: null },
      select: { publishedAt: true },
    });
    if (!current) throw new NotFoundException('Technique not found');
    const { tagIds, ...fields } = input;
    try {
      await this.prisma.$transaction([
        this.prisma.technique.update({
          where: { id },
          data: this.techniqueFields(fields, current.publishedAt),
        }),
        this.prisma.techniqueTag.deleteMany({ where: { techniqueId: id } }),
        this.prisma.techniqueTag.createMany({
          data: tagIds.map((tagId) => ({ techniqueId: id, tagId })),
        }),
      ]);
    } catch (error) {
      throw this.conflict(error, 'technique');
    }
    await this.audit.record(actorId, 'technique.update', `technique:${id}`, {
      slug: input.slug,
      status: input.status,
    });
    return this.technique(id);
  }

  /** Soft delete: lessons and assignments that point at it keep working until they are edited. */
  async deleteTechnique(actorId: string, id: string): Promise<void> {
    const result = await this.prisma.technique.updateMany({
      where: { id, deletedAt: null },
      data: { deletedAt: new Date(), status: 'ARCHIVED' },
    });
    if (result.count === 0) throw new NotFoundException('Technique not found');
    await this.audit.record(actorId, 'technique.delete', `technique:${id}`);
  }

  async addRelation(actorId: string, id: string, input: RelationInput): Promise<AdminTechnique> {
    if (input.toId === id) throw new ConflictException('A technique cannot relate to itself');
    try {
      await this.prisma.techniqueRelation.create({
        data: { fromId: id, toId: input.toId, kind: input.kind, note: input.note },
      });
    } catch (error) {
      if (isUniqueViolation(error)) throw new ConflictException('That relation already exists');
      throw error;
    }
    await this.audit.record(actorId, 'technique.relate', `technique:${id}`, {
      toId: input.toId,
      kind: input.kind,
    });
    return this.technique(id);
  }

  async removeRelation(actorId: string, id: string, relationId: string): Promise<AdminTechnique> {
    const result = await this.prisma.techniqueRelation.deleteMany({
      where: { id: relationId, fromId: id },
    });
    if (result.count === 0) throw new NotFoundException('Relation not found');
    await this.audit.record(actorId, 'technique.unrelate', `technique:${id}`, { relationId });
    return this.technique(id);
  }

  private techniqueFields(
    fields: Omit<AdminTechniqueInput, 'tagIds'>,
    currentPublishedAt: Date | null,
  ) {
    return {
      ...fields,
      positionId: fields.positionId ?? null,
      videoId: fields.videoId ?? null,
      summary: fields.summary || null,
      body: fields.body || null,
      aliases: fields.aliases.map((a) => a.toLowerCase().trim()).filter(Boolean),
      keyDetails: fields.keyDetails.map((d) => d.trim()).filter(Boolean),
      commonMistakes: fields.commonMistakes.map((d) => d.trim()).filter(Boolean),
      publishedAt: publishedAtFor(fields.status, fields.publishedAt, currentPublishedAt),
      earlyAccessFrom: fields.earlyAccessFrom ? new Date(fields.earlyAccessFrom) : null,
    };
  }

  private toRow(r: Row, hasDrill: boolean): AdminTechniqueRow {
    return {
      id: r.id,
      slug: r.slug,
      name: r.name,
      type: r.type,
      level: r.level,
      accessTier: r.accessTier,
      status: r.status,
      position: r.position,
      hasDrill,
      updatedAt: r.updatedAt.toISOString(),
    };
  }

  // ───────────────────────────── Positions ─────────────────────────────

  async positions(): Promise<AdminPosition[]> {
    const rows = await this.prisma.position.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: { _count: { select: { techniques: { where: { deletedAt: null } } } } },
    });
    return rows.map(({ _count, ...p }) => ({
      ...p,
      family: p.family as PositionInput['family'],
      techniqueCount: _count.techniques,
    }));
  }

  async savePosition(
    actorId: string,
    id: string | null,
    input: PositionInput,
  ): Promise<AdminPosition> {
    try {
      const saved = id
        ? await this.prisma.position.update({ where: { id }, data: input })
        : await this.prisma.position.create({ data: input });
      await this.audit.record(
        actorId,
        id ? 'position.update' : 'position.create',
        `position:${saved.id}`,
        { slug: input.slug },
      );
      return (await this.positions()).find((p) => p.id === saved.id)!;
    } catch (error) {
      if (isNotFound(error)) throw new NotFoundException('Position not found');
      throw this.conflict(error, 'position');
    }
  }

  /** Techniques keep existing without a position (the relation is SET NULL). */
  async deletePosition(actorId: string, id: string): Promise<void> {
    const result = await this.prisma.position.deleteMany({ where: { id } });
    if (result.count === 0) throw new NotFoundException('Position not found');
    await this.audit.record(actorId, 'position.delete', `position:${id}`);
  }

  // ───────────────────────────── Tags ──────────────────────────────────

  async tags(): Promise<AdminTag[]> {
    const rows = await this.prisma.tag.findMany({
      orderBy: [{ kind: 'asc' }, { name: 'asc' }],
      include: { _count: { select: { techniques: true } } },
    });
    return rows.map(({ _count, ...t }) => ({
      ...t,
      kind: t.kind as TagInput['kind'],
      techniqueCount: _count.techniques,
    }));
  }

  async saveTag(actorId: string, id: string | null, input: TagInput): Promise<AdminTag> {
    try {
      const saved = id
        ? await this.prisma.tag.update({ where: { id }, data: input })
        : await this.prisma.tag.create({ data: input });
      await this.audit.record(actorId, id ? 'tag.update' : 'tag.create', `tag:${saved.id}`, {
        slug: input.slug,
      });
      return (await this.tags()).find((t) => t.id === saved.id)!;
    } catch (error) {
      if (isNotFound(error)) throw new NotFoundException('Tag not found');
      throw this.conflict(error, 'tag');
    }
  }

  async deleteTag(actorId: string, id: string): Promise<void> {
    const result = await this.prisma.tag.deleteMany({ where: { id } });
    if (result.count === 0) throw new NotFoundException('Tag not found');
    await this.audit.record(actorId, 'tag.delete', `tag:${id}`);
  }

  private conflict(error: unknown, what: string): unknown {
    if (isUniqueViolation(error))
      return new ConflictException(`Another ${what} already uses that slug`);
    return error;
  }
}
