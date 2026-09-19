import type { RosterEntry } from '@bjj/shared';
import { beltRank, isInactive, sortRoster, INACTIVE_AFTER_DAYS } from './roster';

const NOW = new Date('2026-10-08T12:00:00Z');
const daysAgo = (d: number) => new Date(NOW.getTime() - d * 86_400_000).toISOString();

function entry(overrides: Partial<RosterEntry> = {}): RosterEntry {
  return {
    userId: 'u1',
    displayName: 'Athlete',
    avatarUrl: null,
    belt: 'WHITE',
    stripes: 0,
    role: 'ATHLETE',
    seatActive: false,
    joinedAt: daysAgo(100),
    totalSessions: 0,
    enrollments: 0,
    sessionsLast30Days: 0,
    minutesLast30Days: 0,
    openAssignments: 0,
    lastTrainedAt: daysAgo(1),
    ...overrides,
  };
}

describe('isInactive', () => {
  it('treats a never-trained athlete as inactive', () => {
    expect(isInactive(null, NOW)).toBe(true);
  });

  it('is false inside the window and true outside it', () => {
    expect(isInactive(daysAgo(INACTIVE_AFTER_DAYS - 1), NOW)).toBe(false);
    expect(isInactive(daysAgo(INACTIVE_AFTER_DAYS + 1), NOW)).toBe(true);
  });
});

describe('beltRank', () => {
  it('orders belts by seniority', () => {
    expect(beltRank('WHITE')).toBeLessThan(beltRank('BLUE'));
    expect(beltRank('BLUE')).toBeLessThan(beltRank('BLACK'));
  });

  it('does not crash on an unknown belt', () => {
    expect(beltRank('MAGENTA' as never)).toBe(0);
  });
});

describe('sortRoster', () => {
  it('surfaces the LEAST active athletes first — that is the point of the roster', () => {
    const rows = [
      entry({ userId: 'keen', sessionsLast30Days: 12, lastTrainedAt: daysAgo(1) }),
      entry({ userId: 'fading', sessionsLast30Days: 2, lastTrainedAt: daysAgo(9) }),
      entry({ userId: 'gone', sessionsLast30Days: 0, lastTrainedAt: daysAgo(40) }),
      entry({ userId: 'never', sessionsLast30Days: 0, lastTrainedAt: null }),
    ];
    const sorted = sortRoster(rows, { sort: 'activity', inactiveOnly: false }, NOW);
    expect(sorted.map((r) => r.userId)).toEqual(['never', 'gone', 'fading', 'keen']);
  });

  it('filters to inactive athletes only, excluding coaches', () => {
    const rows = [
      entry({ userId: 'active', lastTrainedAt: daysAgo(2) }),
      entry({ userId: 'lapsed', lastTrainedAt: daysAgo(30) }),
      // A coach who does not log sessions is not a retention problem.
      entry({ userId: 'coach', role: 'COACH', lastTrainedAt: null }),
      entry({ userId: 'owner', role: 'OWNER', lastTrainedAt: null }),
    ];
    const sorted = sortRoster(rows, { sort: 'activity', inactiveOnly: true }, NOW);
    expect(sorted.map((r) => r.userId)).toEqual(['lapsed']);
  });

  it('sorts by name and by belt on request', () => {
    const rows = [
      entry({ userId: 'c', displayName: 'Carlos', belt: 'BLUE' }),
      entry({ userId: 'a', displayName: 'Ana', belt: 'BLACK' }),
      entry({ userId: 'b', displayName: 'Bruno', belt: 'WHITE' }),
    ];
    expect(
      sortRoster(rows, { sort: 'name', inactiveOnly: false }, NOW).map((r) => r.displayName),
    ).toEqual(['Ana', 'Bruno', 'Carlos']);
    expect(
      sortRoster(rows, { sort: 'belt', inactiveOnly: false }, NOW).map((r) => r.belt),
    ).toEqual(['BLACK', 'BLUE', 'WHITE']);
  });

  it('does not mutate the array it was given', () => {
    const rows = [entry({ userId: 'x', displayName: 'Zed' }), entry({ userId: 'y', displayName: 'Abe' })];
    sortRoster(rows, { sort: 'name', inactiveOnly: false }, NOW);
    expect(rows.map((r) => r.userId)).toEqual(['x', 'y']);
  });
});
