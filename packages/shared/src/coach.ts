import { z } from 'zod';
import { AcademyRole, AssignmentStatus, Belt, Ruleset } from './enums.js';
import type { AttendanceSummary } from './attendance.js';

/** Academy header a coach sees: identity, the invite code to share, and seat usage. */
export interface AcademyDetail {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  city: string | null;
  /** Only returned to OWNER/COACH — it is effectively a join credential. */
  inviteCode: string;
  myRole: AcademyRole;
  memberCount: number;
  coachCount: number;
  seatLimit: number;
  seatsUsed: number;
}

/** One academy in an admin's list of every academy on the platform. */
export interface AdminAcademy {
  id: string;
  name: string;
  slug: string;
  city: string | null;
  memberCount: number;
  createdAt: string;
}

/** One row of the coach's roster. */
export interface RosterEntry {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  belt: Belt;
  stripes: number;
  role: AcademyRole;
  seatActive: boolean;
  joinedAt: string;
  totalSessions: number;
  enrollments: number;
  sessionsLast30Days: number;
  minutesLast30Days: number;
  openAssignments: number;
  /** null when they have never logged a session — the group a coach most needs to see. */
  lastTrainedAt: string | null;
}

export const rosterQuerySchema = z.object({
  sort: z.enum(['activity', 'name', 'belt', 'joined']).default('activity'),
  /** athletes with no session in the last 14 days */
  inactiveOnly: z
    .enum(['true', 'false', '1', '0'])
    .transform((v) => v === 'true' || v === '1')
    .default(false),
});
export type RosterQuery = z.infer<typeof rosterQuerySchema>;

/** What a coach sees when they tap an athlete. */
export interface AthleteDetail {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  belt: Belt;
  stripes: number;
  role: AcademyRole;
  joinedAt: string;
  trainingSince: string | null;
  stats: {
    totalSessions: number;
    totalMinutes: number;
    sessionsLast30Days: number;
    minutesLast30Days: number;
    lastTrainedAt: string | null;
    lessonsCompleted: number;
  };
  /** Attendance at the academy's classes over the last 90 days. */
  attendance: AttendanceSummary;
  recentSessions: Array<{
    id: string;
    date: string;
    minutes: number;
    ruleset: Ruleset;
    rounds: number;
    intensity: number | null;
  }>;
  /** Assignments this coach's academy has set for them, newest first. */
  assignments: Array<{
    id: string;
    title: string;
    status: AssignmentStatus;
    dueAt: string | null;
    isOverdue: boolean;
  }>;
  programs: Array<{
    programId: string;
    title: string;
    lessonsCompleted: number;
    lessonTotal: number;
  }>;
}

/** An assignment as its author sees it, with how the cohort is doing on it. */
export interface CoachAssignment {
  id: string;
  message: string | null;
  dueAt: string | null;
  createdAt: string;
  isOverdue: boolean;
  target:
    | { kind: 'athlete'; userId: string; displayName: string }
    | { kind: 'academy'; academyId: string; name: string };
  content:
    | { kind: 'technique'; slug: string; title: string }
    | { kind: 'program'; slug: string; title: string };
  /** For a whole-gym assignment this is how many members have finished it. */
  completion: { completed: number; total: number };
}

export const coachAssignmentQuerySchema = z.object({
  status: z.enum(['open', 'completed', 'all']).default('open'),
});
export type CoachAssignmentQuery = z.infer<typeof coachAssignmentQuerySchema>;

/**
 * Athletes a coach may assign to — the picker on the assign screen.
 * Deliberately separate from the roster: no training metrics, so it stays cheap to fetch.
 */
export interface AssignableAthlete {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  belt: Belt;
}
