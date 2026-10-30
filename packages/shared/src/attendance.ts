import { z } from 'zod';
import { AttendanceStatus, Belt, Ruleset } from './enums.js';

export const createClassSchema = z.object({
  title: z.string().min(2).max(100).trim().optional(),
  /** Defaults to now, so "take attendance for the class I'm standing in" is one tap. */
  startsAt: z.iso.datetime().optional(),
  durationMinutes: z.number().int().min(15).max(300).default(60),
  ruleset: Ruleset.default('GI'),
  notes: z.string().max(500).optional(),
});
export type CreateClassInput = z.infer<typeof createClassSchema>;

export const classQuerySchema = z.object({
  from: z.iso.datetime().optional(),
  to: z.iso.datetime().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});
export type ClassQuery = z.infer<typeof classQuerySchema>;

/** A class in the coach's list, with how many were marked in. */
export interface ClassSessionSummary {
  id: string;
  title: string;
  startsAt: string;
  durationMinutes: number;
  ruleset: Ruleset;
  notes: string | null;
  coach: { id: string; displayName: string } | null;
  attended: number;
  /** Members with an explicit ABSENT/EXCUSED record. */
  absent: number;
  /** Roster members with no record at all — the class is only half taken. */
  unmarked: number;
  rosterSize: number;
}

/** One row on the attendance-taking screen. */
export interface AttendanceRow {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  belt: Belt;
  stripes: number;
  /** null = not yet marked. Absence of a record is NOT an absence. */
  status: AttendanceStatus | null;
  /** How many of the academy's last 10 classes this athlete attended. */
  recentAttended: number;
  recentTotal: number;
}

/** The attendance screen's whole payload: the class plus every roster member's state. */
export interface ClassAttendance {
  session: ClassSessionSummary;
  rows: AttendanceRow[];
}

export const markAttendanceSchema = z.object({
  entries: z
    .array(
      z.object({
        userId: z.uuid(),
        /** null clears the record, returning the athlete to "not marked". */
        status: AttendanceStatus.nullable(),
      }),
    )
    .min(1)
    .max(200),
});
export type MarkAttendanceInput = z.infer<typeof markAttendanceSchema>;

/** Attendance figures for one athlete, shown on their coach-facing profile. */
export interface AttendanceSummary {
  /** Classes the academy held in the window. */
  classesHeld: number;
  attended: number;
  excused: number;
  /** attended / classesHeld, 0 when no classes were held — never NaN. */
  rate: number;
  lastAttendedAt: string | null;
  /** Consecutive most-recent academy classes attended. */
  streak: number;
}

/** Local, unsaved edits on the register, keyed by athlete. null = explicitly cleared. */
export type AttendanceEdits = Record<string, AttendanceStatus | null>;

/**
 * What the register still has to send: the edits that actually differ from the server's state.
 *
 * Tapping a name back to the value it already had is not a change, so this keeps a coach's
 * fidgeting from generating writes, and makes the save button's count honest.
 */
export function pendingAttendanceEntries(
  rows: Array<Pick<AttendanceRow, 'userId' | 'status'>>,
  edits: AttendanceEdits,
): Array<{ userId: string; status: AttendanceStatus | null }> {
  return rows.flatMap((row) => {
    if (!(row.userId in edits)) return [];
    const next = edits[row.userId] ?? null;
    return next === row.status ? [] : [{ userId: row.userId, status: next }];
  });
}

// ─────────────────────────────── Timetable ───────────────────────────────

/**
 * One weekly slot, in the academy's own time zone. Times are wall-clock minutes past midnight,
 * so "18:00" stays 18:00 on the gym's clock through daylight-saving changes.
 */
export const timetableSlotInputSchema = z.object({
  /** Defaults to one built from the time of day and ruleset, like "Evening no-gi class". */
  title: z.string().min(2).max(100).trim().optional(),
  /** ISO weekday: 1 = Monday … 7 = Sunday. */
  weekday: z.number().int().min(1).max(7),
  /** Minutes past local midnight: 18:30 is 1110. */
  startMinute: z.number().int().min(0).max(1439),
  durationMinutes: z.number().int().min(15).max(300).default(60),
  ruleset: Ruleset.default('GI'),
});
export type TimetableSlotInput = z.infer<typeof timetableSlotInputSchema>;

export interface TimetableSlot {
  id: string;
  title: string;
  weekday: number;
  startMinute: number;
  durationMinutes: number;
  ruleset: Ruleset;
}

export interface Timetable {
  /** Null until the academy sets one; slots cannot be added before then. */
  timezone: string | null;
  /** Monday first, then by start time. */
  slots: TimetableSlot[];
}

export const timetableDayQuerySchema = z.object({
  /** YYYY-MM-DD in the academy's time zone. Defaults to the academy's today. */
  date: z.iso.date().optional(),
});
export type TimetableDayQuery = z.infer<typeof timetableDayQuerySchema>;

/** A slot as it falls on one particular day, and whether its register has been opened. */
export interface TimetableOccurrence {
  slot: TimetableSlot;
  startsAt: string;
  /** The class opened from this slot on this day, or null if nobody has taken its register. */
  classId: string | null;
  attended: number;
}

export interface TimetableDay {
  date: string;
  timezone: string;
  classes: TimetableOccurrence[];
}

export const openTimetableClassSchema = z.object({
  /** YYYY-MM-DD in the academy's time zone. Defaults to today; never a future day. */
  date: z.iso.date().optional(),
});
export type OpenTimetableClassInput = z.infer<typeof openTimetableClassSchema>;

export const academySettingsSchema = z.object({
  /** IANA name, e.g. "America/Sao_Paulo". Checked against the server's zone database. */
  timezone: z.string().min(1).max(64),
});
export type AcademySettingsInput = z.infer<typeof academySettingsSchema>;
