import { countOpenPerAthlete, type OpenAssignmentRow } from './open-assignments';

const MEMBERS = ['a', 'b', 'c'];

function personal(athleteId: string, completions: OpenAssignmentRow['completions'] = []): OpenAssignmentRow {
  return { athleteId, completions };
}
function gymWide(completions: OpenAssignmentRow['completions'] = []): OpenAssignmentRow {
  return { athleteId: null, completions };
}

describe('countOpenPerAthlete', () => {
  it('reports zero for every member when nothing is assigned', () => {
    expect([...countOpenPerAthlete([], MEMBERS)]).toEqual([['a', 0], ['b', 0], ['c', 0]]);
  });

  it('counts a personal assignment against only that athlete', () => {
    const counts = countOpenPerAthlete([personal('b')], MEMBERS);
    expect(counts.get('a')).toBe(0);
    expect(counts.get('b')).toBe(1);
  });

  it('counts a gym-wide assignment against everyone', () => {
    // A plain groupBy on athleteId missed these entirely, since gym-wide rows have none.
    const counts = countOpenPerAthlete([gymWide()], MEMBERS);
    expect([...counts.values()]).toEqual([1, 1, 1]);
  });

  it('drops an athlete who already completed a gym-wide assignment', () => {
    const counts = countOpenPerAthlete(
      [gymWide([{ userId: 'b', status: 'COMPLETED' }])],
      MEMBERS,
    );
    expect(counts.get('a')).toBe(1);
    expect(counts.get('b')).toBe(0);
  });

  it('treats SKIPPED as settled but IN_PROGRESS as still owed', () => {
    const counts = countOpenPerAthlete(
      [gymWide([
        { userId: 'a', status: 'SKIPPED' },
        { userId: 'b', status: 'IN_PROGRESS' },
      ])],
      MEMBERS,
    );
    expect(counts.get('a')).toBe(0);
    expect(counts.get('b')).toBe(1);
    expect(counts.get('c')).toBe(1);
  });

  it('adds personal and gym-wide assignments together', () => {
    const counts = countOpenPerAthlete([gymWide(), personal('a'), personal('a')], MEMBERS);
    expect(counts.get('a')).toBe(3);
    expect(counts.get('b')).toBe(1);
  });

  it('ignores an assignment naming someone no longer on the roster', () => {
    const counts = countOpenPerAthlete([personal('former-member')], MEMBERS);
    expect([...counts.keys()]).toEqual(MEMBERS);
    expect([...counts.values()]).toEqual([0, 0, 0]);
  });
});
