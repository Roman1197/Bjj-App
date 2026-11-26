import {
  countsAsAttended,
  type AttendanceStatus,
  type AttendanceSummary,
  type Ruleset,
} from '@bjj/shared';

/** Classes considered when showing an athlete's recent form on the marking screen. */
export const RECENT_CLASS_WINDOW = 10;

/**
 * Auto-title for a class or timetable slot, so taking attendance is one tap. BJJ timetables are
 * built around time of day, which is how coaches refer to them. `hour` is on the gym's clock —
 * the server's would title a São Paulo evening class by the time in UTC.
 */
export function defaultClassTitle(hour: number, ruleset: Ruleset): string {
  const partOfDay =
    hour < 11 ? 'Morning' : hour < 15 ? 'Midday' : hour < 18 ? 'Afternoon' : 'Evening';
  const style = ruleset === 'NOGI' ? 'no-gi' : ruleset === 'GI' ? 'gi' : 'open mat';
  return `${partOfDay} ${style} class`;
}

/**
 * Attendance rate for one athlete over a set of classes the academy held.
 *
 * Two rules that matter:
 *  - a class with NO record for this athlete counts against them (they were not there), but
 *  - an EXCUSED record removes the class from the denominator entirely — an injured athlete's
 *    rate should not decay while they are cleared to be away.
 */
export function summarizeAttendance(
  classes: Array<{ id: string; startsAt: Date }>,
  records: Map<string, { status: AttendanceStatus; startsAt: Date }>,
): AttendanceSummary {
  let attended = 0;
  let excused = 0;
  let lastAttendedAt: Date | null = null;

  // Newest first, so the streak walk below reads naturally.
  const ordered = [...classes].sort((a, b) => b.startsAt.getTime() - a.startsAt.getTime());

  for (const held of ordered) {
    const record = records.get(held.id);
    if (record === undefined) continue;

    if (record.status === 'EXCUSED') {
      excused += 1;
      continue;
    }
    if (countsAsAttended(record.status)) {
      attended += 1;
      if (lastAttendedAt === null || held.startsAt > lastAttendedAt) {
        lastAttendedAt = held.startsAt;
      }
    }
  }

  const countable = ordered.length - excused;

  let streak = 0;
  for (const held of ordered) {
    const record = records.get(held.id);
    // An excused class neither breaks a streak nor extends it.
    if (record?.status === 'EXCUSED') continue;
    if (record !== undefined && countsAsAttended(record.status)) {
      streak += 1;
      continue;
    }
    break;
  }

  return {
    classesHeld: ordered.length,
    attended,
    excused,
    rate: countable > 0 ? attended / countable : 0,
    lastAttendedAt: lastAttendedAt?.toISOString() ?? null,
    streak,
  };
}

/** Headcounts for a class, used on the coach's class list. */
export function tallyClass(
  statuses: Array<AttendanceStatus>,
  rosterSize: number,
): { attended: number; absent: number; unmarked: number } {
  const attended = statuses.filter((s) => countsAsAttended(s)).length;
  const absent = statuses.filter((s) => s === 'ABSENT' || s === 'EXCUSED').length;
  return {
    attended,
    absent,
    // Never negative: someone can be marked after leaving the academy, so records can
    // outnumber the current roster.
    unmarked: Math.max(0, rosterSize - statuses.length),
  };
}
