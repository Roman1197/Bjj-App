import { z } from 'zod';
import { AssignmentStatus, Ruleset } from './enums.js';
import { cursorQuerySchema } from './pagination.js';

export const createTrainingSessionSchema = z.object({
  date: z.iso.datetime(),
  minutes: z.number().int().min(1).max(600),
  ruleset: Ruleset.default('GI'),
  rounds: z.number().int().min(0).max(50).default(0),
  intensity: z.number().int().min(1).max(5).optional(),
  academyId: z.uuid().optional(),
  notes: z.string().max(2000).optional(),
  entries: z
    .array(
      z.object({
        techniqueId: z.uuid().optional(),
        label: z.string().max(120).optional(),
        reps: z.number().int().min(0).max(1000).optional(),
        note: z.string().max(500).optional(),
      }),
    )
    .max(30)
    .default([]),
});
export type CreateTrainingSessionInput = z.infer<typeof createTrainingSessionSchema>;

export const trainingSessionQuerySchema = cursorQuerySchema.extend({
  from: z.iso.datetime().optional(),
  to: z.iso.datetime().optional(),
});

export interface TrainingStats {
  totalSessions: number;
  totalMinutes: number;
  currentStreakWeeks: number;
  sessionsThisWeek: number;
  byRuleset: Record<Ruleset, number>;
  mostDrilled: Array<{ techniqueId: string; name: string; count: number }>;
}

export const lessonProgressSchema = z.object({
  secondsWatched: z.number().int().min(0).max(86_400),
  completed: z.boolean().default(false),
});
export type LessonProgressInput = z.infer<typeof lessonProgressSchema>;

export const createAssignmentSchema = z
  .object({
    athleteId: z.uuid().optional(),
    academyId: z.uuid().optional(),
    programId: z.uuid().optional(),
    techniqueId: z.uuid().optional(),
    message: z.string().max(1000).optional(),
    dueAt: z.iso.datetime().optional(),
  })
  .refine((v) => Boolean(v.athleteId) !== Boolean(v.academyId), {
    message: 'Assign to exactly one of athleteId or academyId',
  })
  .refine((v) => Boolean(v.programId) !== Boolean(v.techniqueId), {
    message: 'Assign exactly one of programId or techniqueId',
  });
export type CreateAssignmentInput = z.infer<typeof createAssignmentSchema>;

export const updateAssignmentSchema = z.object({ status: AssignmentStatus });

/**
 * An assignment as the athlete sees it. `myStatus` is this athlete's own progress, read from
 * their AssignmentCompletion row — a gym-wide assignment is one shared record, so progress
 * can never live on the assignment itself.
 */
export interface AthleteAssignment {
  id: string;
  message: string | null;
  dueAt: string | null;
  isOverdue: boolean;
  myStatus: AssignmentStatus;
  scope: 'personal' | 'academy';
  coach: { displayName: string; avatarUrl: string | null };
  content: { kind: 'technique' | 'program'; slug: string; title: string };
}
