import { type AssignmentStatus } from '@bjj/shared';

export interface OpenAssignmentRow {
  /** null for a gym-wide assignment, which applies to every member. */
  athleteId: string | null;
  completions: Array<{ userId: string; status: AssignmentStatus }>;
}

/**
 * How many assignments each member still owes.
 *
 * Two things a plain `groupBy` on Assignment gets wrong: gym-wide assignments have no
 * athleteId, so they are owed by everyone; and progress lives in AssignmentCompletion, so an
 * athlete who finished a shared assignment must not still be counted against it.
 */
export function countOpenPerAthlete(
  assignments: OpenAssignmentRow[],
  memberIds: string[],
): Map<string, number> {
  const counts = new Map<string, number>(memberIds.map((id) => [id, 0]));

  for (const assignment of assignments) {
    const assignees = assignment.athleteId === null ? memberIds : [assignment.athleteId];
    const finished = new Set(
      assignment.completions
        .filter((c) => c.status === 'COMPLETED' || c.status === 'SKIPPED')
        .map((c) => c.userId),
    );

    for (const userId of assignees) {
      if (finished.has(userId)) continue;
      // A personal assignment can name someone who is no longer on the roster.
      if (!counts.has(userId)) continue;
      counts.set(userId, (counts.get(userId) ?? 0) + 1);
    }
  }

  return counts;
}
