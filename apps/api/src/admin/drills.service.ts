import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type {
  AdminDrill,
  DrillInput,
  DrillLibraryResponse,
  DrillPose,
  DrillPoseInput,
  DrillStep,
} from '@bjj/shared';
import { PrismaService } from '../common/prisma/prisma.service';
import { AuditService, isUniqueViolation } from './audit.service';

const FIGURE_KEYS = ['hip', 'head', 'armN', 'armF', 'legN', 'legF'] as const;

/**
 * What the app needs to draw every step: a base pose that exists, and, once the step is laid
 * over it, both people complete (a hip, a torso or neck, a head and four limbs). A step with no
 * partner in its base pose or itself is solo (an exercise done alone) and needs only you. The
 * app's parser fails on anything less, so this is checked before a drill is saved, not on a phone.
 */
export function drillProblems(steps: DrillStep[], poses: Record<string, DrillPose>): string[] {
  const problems: string[] = [];
  steps.forEach((step, i) => {
    const label = `Step ${i + 1}`;
    const base = step.from ? poses[step.from] : undefined;
    if (step.from && !base) {
      problems.push(`${label}: there is no base pose called "${step.from}"`);
      return;
    }
    const solo = !base?.b && !step.b;
    for (const who of solo ? (['a'] as const) : (['a', 'b'] as const)) {
      const merged: Record<string, unknown> = { ...(base?.[who] ?? {}) };
      for (const [k, v] of Object.entries(step[who] ?? {})) {
        merged[k] = v;
        if (k === 'torso') delete merged.neck;
        if (k === 'neck') delete merged.torso;
      }
      const missing: string[] = FIGURE_KEYS.filter((k) => merged[k] === undefined);
      if (merged.torso === undefined && merged.neck === undefined) missing.push('torso');
      if (missing.length > 0) {
        problems.push(
          `${label}: ${who === 'a' ? 'you (a)' : 'partner (b)'} has no ${missing.join(', ')}`,
        );
      }
    }
  });
  return problems;
}

@Injectable()
export class DrillsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async poses(): Promise<Record<string, DrillPose>> {
    const rows = await this.prisma.drillPose.findMany({ orderBy: { name: 'asc' } });
    return Object.fromEntries(rows.map((r) => [r.name, r.data as unknown as DrillPose]));
  }

  async list(): Promise<AdminDrill[]> {
    const rows = await this.prisma.drill.findMany({
      orderBy: [{ kind: 'asc' }, { sortOrder: 'asc' }, { title: 'asc' }],
    });
    return rows.map((d) => this.toAdmin(d));
  }

  async get(id: string): Promise<AdminDrill> {
    const d = await this.prisma.drill.findUnique({ where: { id } });
    if (!d) throw new NotFoundException('Drill not found');
    return this.toAdmin(d);
  }

  async save(actorId: string, id: string | null, input: DrillInput): Promise<AdminDrill> {
    const problems = drillProblems(input.steps, await this.poses());
    if (problems.length > 0) {
      throw new BadRequestException({
        message: 'This drill cannot be drawn',
        errors: problems.map((message) => ({ path: 'steps', message })),
      });
    }
    const data = { ...input, steps: input.steps as unknown as Prisma.InputJsonValue };
    try {
      const saved = id
        ? await this.prisma.drill.update({ where: { id }, data })
        : await this.prisma.drill.create({ data });
      await this.audit.record(actorId, id ? 'drill.update' : 'drill.create', `drill:${saved.id}`, {
        slug: input.slug,
      });
      return this.toAdmin(saved);
    } catch (error) {
      if (isUniqueViolation(error))
        throw new ConflictException('Another drill already uses that slug');
      if ((error as { code?: string }).code === 'P2025')
        throw new NotFoundException('Drill not found');
      throw error;
    }
  }

  async remove(actorId: string, id: string): Promise<void> {
    const result = await this.prisma.drill.deleteMany({ where: { id } });
    if (result.count === 0) throw new NotFoundException('Drill not found');
    await this.audit.record(actorId, 'drill.delete', `drill:${id}`);
  }

  async savePose(actorId: string, input: DrillPoseInput): Promise<Record<string, DrillPose>> {
    const data = input.pose as unknown as Prisma.InputJsonValue;
    await this.prisma.drillPose.upsert({
      where: { name: input.name },
      create: { name: input.name, data },
      update: { data },
    });
    await this.audit.record(actorId, 'drill.pose_save', `pose:${input.name}`);
    return this.poses();
  }

  /** A pose in use cannot go: every drill that starts from it would stop drawing. */
  async removePose(actorId: string, name: string): Promise<Record<string, DrillPose>> {
    const users = (
      await this.prisma.drill.findMany({ select: { title: true, steps: true } })
    ).filter((d) => (d.steps as Array<{ from?: string }>).some((s) => s.from === name));
    if (users.length > 0) {
      throw new ConflictException(`Used by ${users.map((u) => u.title).join(', ')}`);
    }
    const result = await this.prisma.drillPose.deleteMany({ where: { name } });
    if (result.count === 0) throw new NotFoundException('Pose not found');
    await this.audit.record(actorId, 'drill.pose_delete', `pose:${name}`);
    return this.poses();
  }

  /** What the app downloads: published drills in the drills.json shape the app already reads. */
  async library(): Promise<DrillLibraryResponse> {
    const [poses, drills] = await Promise.all([
      this.poses(),
      this.prisma.drill.findMany({
        where: { status: 'PUBLISHED' },
        orderBy: [{ kind: 'asc' }, { sortOrder: 'asc' }, { title: 'asc' }],
      }),
    ]);
    return {
      poses,
      drills: drills.map((d) => ({
        id: d.slug,
        kind: d.kind as 'position' | 'technique' | 'exercise',
        title: d.title,
        steps: d.steps as unknown as DrillStep[],
      })),
    };
  }

  private toAdmin(d: Prisma.DrillGetPayload<object>): AdminDrill {
    return {
      id: d.id,
      slug: d.slug,
      kind: d.kind as AdminDrill['kind'],
      title: d.title,
      status: d.status,
      sortOrder: d.sortOrder,
      steps: d.steps as unknown as DrillStep[],
      updatedAt: d.updatedAt.toISOString(),
    };
  }
}
