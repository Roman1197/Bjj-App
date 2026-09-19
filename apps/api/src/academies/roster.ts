import type { Belt, RosterEntry, RosterQuery } from '@bjj/shared';

/** An athlete with no logged session in this many days is "inactive" on the coach's roster. */
export const INACTIVE_AFTER_DAYS = 14;

const BELT_ORDER: Belt[] = ['WHITE', 'BLUE', 'PURPLE', 'BROWN', 'BLACK', 'CORAL', 'RED'];

export function beltRank(belt: Belt): number {
  const index = BELT_ORDER.indexOf(belt);
  return index === -1 ? 0 : index;
}

export function isInactive(lastTrainedAt: string | null, now: Date = new Date()): boolean {
  if (lastTrainedAt === null) return true;
  const elapsedDays = (now.getTime() - new Date(lastTrainedAt).getTime()) / 86_400_000;
  return elapsedDays > INACTIVE_AFTER_DAYS;
}

/**
 * Sorting and filtering happen here rather than in SQL because "activity" mixes columns from
 * three tables, and a roster is tens of rows, not thousands.
 *
 * `activity` deliberately puts the *least* active first: the whole point of a coach roster is
 * spotting who has stopped showing up, not celebrating who hasn't.
 */
export function sortRoster(
  entries: RosterEntry[],
  query: RosterQuery,
  now: Date = new Date(),
): RosterEntry[] {
  const filtered = query.inactiveOnly
    ? entries.filter((e) => e.role === 'ATHLETE' && isInactive(e.lastTrainedAt, now))
    : entries;

  const sorted = [...filtered];
  switch (query.sort) {
    case 'name':
      sorted.sort((a, b) => a.displayName.localeCompare(b.displayName));
      break;
    case 'belt':
      sorted.sort(
        (a, b) => beltRank(b.belt) - beltRank(a.belt) || a.displayName.localeCompare(b.displayName),
      );
      break;
    case 'joined':
      sorted.sort((a, b) => new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime());
      break;
    case 'activity':
    default:
      sorted.sort(
        (a, b) =>
          a.sessionsLast30Days - b.sessionsLast30Days ||
          lastTrainedTime(a.lastTrainedAt) - lastTrainedTime(b.lastTrainedAt),
      );
      break;
  }
  return sorted;
}

/** Never-trained sorts first; that athlete needs the coach's attention most. */
function lastTrainedTime(lastTrainedAt: string | null): number {
  return lastTrainedAt === null ? 0 : new Date(lastTrainedAt).getTime();
}
