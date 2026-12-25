import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  AdminListQuery,
  AdminPage,
  AdminProgram,
  AdminProgramRow,
  LessonInput,
  ModuleInput,
  ProgramInput,
} from '@bjj/shared';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../common/prisma/prisma.service';
import { publishedAtFor } from './admin-content.service';
import { AuditService, isNotFound, isUniqueViolation } from './audit.service';

const detailInclude = {
  modules: {
    orderBy: { sortOrder: 'asc' },
    include: {
      lessons: {
        orderBy: { sortOrder: 'asc' },
        include: { technique: { select: { id: true, slug: true, name: true } } },
      },
    },
  },
} satisfies Prisma.ProgramInclude;

/** True when [ids] is exactly [current], in any order: a reorder must name every item once. */
export function isPermutation(ids: string[], current: string[]): boolean {
  return (
    ids.length === current.length &&
    new Set(ids).size === ids.length &&
    ids.every((id) => current.includes(id))
  );
}

@Injectable()
export class ProgramsAdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list(query: AdminListQuery): Promise<AdminPage<AdminProgramRow>> {
    const where: Prisma.ProgramWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.q
        ? {
            OR: [
              { title: { contains: query.q, mode: 'insensitive' } },
              { slug: { contains: query.q, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const [total, rows] = await Promise.all([
      this.prisma.program.count({ where }),
      this.prisma.program.findMany({
        where,
        orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        include: {
          modules: { select: { _count: { select: { lessons: true } } } },
          _count: { select: { enrollments: true } },
        },
      }),
    ]);
    return {
      items: rows.map((p) => ({
        id: p.id,
        slug: p.slug,
        title: p.title,
        accessTier: p.accessTier,
        status: p.status,
        level: p.level,
        moduleCount: p.modules.length,
        lessonCount: p.modules.reduce((n, m) => n + m._count.lessons, 0),
        enrolled: p._count.enrollments,
        updatedAt: p.updatedAt.toISOString(),
      })),
      total,
      page: query.page,
      pageSize: query.pageSize,
    };
  }

  async get(id: string): Promise<AdminProgram> {
    const p = await this.prisma.program.findUnique({ where: { id }, include: detailInclude });
    if (!p) throw new NotFoundException('Program not found');
    return {
      id: p.id,
      slug: p.slug,
      title: p.title,
      subtitle: p.subtitle,
      description: p.description,
      coverUrl: p.coverUrl,
      level: p.level,
      ruleset: p.ruleset,
      accessTier: p.accessTier,
      status: p.status,
      earlyAccessFrom: p.earlyAccessFrom?.toISOString() ?? null,
      earlyAccessTier: p.earlyAccessTier,
      publishedAt: p.publishedAt?.toISOString() ?? null,
      updatedAt: p.updatedAt.toISOString(),
      modules: p.modules.map((m) => ({
        id: m.id,
        title: m.title,
        summary: m.summary,
        lessons: m.lessons.map((l) => ({
          id: l.id,
          title: l.title,
          notes: l.notes,
          drillReps: l.drillReps,
          drillMinutes: l.drillMinutes,
          isPreview: l.isPreview,
          techniqueId: l.techniqueId,
          technique: l.technique,
        })),
      })),
    };
  }

  async save(actorId: string, id: string | null, input: ProgramInput): Promise<AdminProgram> {
    const current = id
      ? await this.prisma.program.findUnique({ where: { id }, select: { publishedAt: true } })
      : null;
    if (id && !current) throw new NotFoundException('Program not found');
    const data = {
      ...input,
      earlyAccessFrom: input.earlyAccessFrom ? new Date(input.earlyAccessFrom) : null,
      publishedAt: publishedAtFor(input.status, null, current?.publishedAt ?? null),
    };
    try {
      const saved = id
        ? await this.prisma.program.update({ where: { id }, data })
        : await this.prisma.program.create({ data: { ...data, authorId: actorId } });
      await this.audit.record(
        actorId,
        id ? 'program.update' : 'program.create',
        `program:${saved.id}`,
        {
          slug: input.slug,
          status: input.status,
        },
      );
      return this.get(saved.id);
    } catch (error) {
      if (isUniqueViolation(error))
        throw new ConflictException('Another program already uses that slug');
      throw error;
    }
  }

  /** People's progress lives under a program, so one anyone has started is archived instead. */
  async remove(actorId: string, id: string): Promise<void> {
    const enrolled = await this.prisma.enrollment.count({ where: { programId: id } });
    if (enrolled > 0) {
      throw new ConflictException(
        `${enrolled} people are enrolled. Archive it instead, so their progress is kept.`,
      );
    }
    const result = await this.prisma.program.deleteMany({ where: { id } });
    if (result.count === 0) throw new NotFoundException('Program not found');
    await this.audit.record(actorId, 'program.delete', `program:${id}`);
  }

  // ───────────────────────────── Modules ───────────────────────────────

  async addModule(actorId: string, programId: string, input: ModuleInput): Promise<AdminProgram> {
    const count = await this.prisma.programModule.count({ where: { programId } });
    try {
      await this.prisma.programModule.create({ data: { ...input, programId, sortOrder: count } });
    } catch (error) {
      if ((error as { code?: string }).code === 'P2003')
        throw new NotFoundException('Program not found');
      throw error;
    }
    await this.audit.record(actorId, 'program.module_add', `program:${programId}`, {
      title: input.title,
    });
    return this.get(programId);
  }

  async updateModule(
    actorId: string,
    programId: string,
    moduleId: string,
    input: ModuleInput,
  ): Promise<AdminProgram> {
    const result = await this.prisma.programModule.updateMany({
      where: { id: moduleId, programId },
      data: input,
    });
    if (result.count === 0) throw new NotFoundException('Module not found');
    await this.audit.record(actorId, 'program.module_update', `program:${programId}`, { moduleId });
    return this.get(programId);
  }

  async removeModule(actorId: string, programId: string, moduleId: string): Promise<AdminProgram> {
    const result = await this.prisma.programModule.deleteMany({
      where: { id: moduleId, programId },
    });
    if (result.count === 0) throw new NotFoundException('Module not found');
    await this.audit.record(actorId, 'program.module_delete', `program:${programId}`, { moduleId });
    return this.get(programId);
  }

  async reorderModules(actorId: string, programId: string, ids: string[]): Promise<AdminProgram> {
    const current = (
      await this.prisma.programModule.findMany({ where: { programId }, select: { id: true } })
    ).map((m) => m.id);
    if (!isPermutation(ids, current))
      throw new BadRequestException('Send every module of this program once, in the new order');
    await this.prisma.$transaction(
      ids.map((id, i) =>
        this.prisma.programModule.update({ where: { id }, data: { sortOrder: i } }),
      ),
    );
    await this.audit.record(actorId, 'program.module_reorder', `program:${programId}`);
    return this.get(programId);
  }

  // ───────────────────────────── Lessons ───────────────────────────────

  private async moduleOf(programId: string, moduleId: string): Promise<void> {
    const found = await this.prisma.programModule.count({ where: { id: moduleId, programId } });
    if (found === 0) throw new NotFoundException('Module not found');
  }

  async addLesson(
    actorId: string,
    programId: string,
    moduleId: string,
    input: LessonInput,
  ): Promise<AdminProgram> {
    await this.moduleOf(programId, moduleId);
    const count = await this.prisma.lesson.count({ where: { moduleId } });
    await this.prisma.lesson.create({ data: { ...input, moduleId, sortOrder: count } });
    await this.audit.record(actorId, 'program.lesson_add', `program:${programId}`, {
      moduleId,
      title: input.title,
    });
    return this.get(programId);
  }

  async updateLesson(
    actorId: string,
    programId: string,
    lessonId: string,
    input: LessonInput,
  ): Promise<AdminProgram> {
    try {
      const result = await this.prisma.lesson.updateMany({
        where: { id: lessonId, module: { programId } },
        data: input,
      });
      if (result.count === 0) throw new NotFoundException('Lesson not found');
    } catch (error) {
      if (isNotFound(error)) throw new NotFoundException('Lesson not found');
      throw error;
    }
    await this.audit.record(actorId, 'program.lesson_update', `program:${programId}`, { lessonId });
    return this.get(programId);
  }

  async removeLesson(actorId: string, programId: string, lessonId: string): Promise<AdminProgram> {
    const result = await this.prisma.lesson.deleteMany({
      where: { id: lessonId, module: { programId } },
    });
    if (result.count === 0) throw new NotFoundException('Lesson not found');
    await this.audit.record(actorId, 'program.lesson_delete', `program:${programId}`, { lessonId });
    return this.get(programId);
  }

  async reorderLessons(
    actorId: string,
    programId: string,
    moduleId: string,
    ids: string[],
  ): Promise<AdminProgram> {
    await this.moduleOf(programId, moduleId);
    const current = (
      await this.prisma.lesson.findMany({ where: { moduleId }, select: { id: true } })
    ).map((l) => l.id);
    if (!isPermutation(ids, current))
      throw new BadRequestException('Send every lesson of this module once, in the new order');
    await this.prisma.$transaction(
      ids.map((id, i) => this.prisma.lesson.update({ where: { id }, data: { sortOrder: i } })),
    );
    await this.audit.record(actorId, 'program.lesson_reorder', `program:${programId}`, {
      moduleId,
    });
    return this.get(programId);
  }
}
