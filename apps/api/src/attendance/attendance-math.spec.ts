import type { AttendanceStatus } from '@bjj/shared';
import { defaultClassTitle, summarizeAttendance, tallyClass } from './attendance-math';

const at = (iso: string) => new Date(iso);

function classes(...isos: string[]): Array<{ id: string; startsAt: Date }> {
  return isos.map((iso, i) => ({ id: `c${i}`, startsAt: at(iso) }));
}

function records(
  entries: Array<[string, AttendanceStatus]>,
  held: Array<{ id: string; startsAt: Date }>,
): Map<string, { status: AttendanceStatus; startsAt: Date }> {
  const byId = new Map(held.map((h) => [h.id, h.startsAt]));
  return new Map(
    entries.map(([id, status]) => [id, { status, startsAt: byId.get(id) ?? at('2026-01-01') }]),
  );
}

describe('defaultClassTitle', () => {
  it('names the class by time of day and ruleset', () => {
    expect(defaultClassTitle(at('2026-10-08T07:00:00'), 'GI')).toBe('Morning gi class');
    expect(defaultClassTitle(at('2026-10-08T19:30:00'), 'NOGI')).toBe('Evening no-gi class');
    expect(defaultClassTitle(at('2026-10-08T12:00:00'), 'BOTH')).toBe('Midday open mat class');
    expect(defaultClassTitle(at('2026-10-08T16:00:00'), 'GI')).toBe('Afternoon gi class');
  });
});

describe('summarizeAttendance', () => {
  const held = classes(
    '2026-10-01T19:00:00Z',
    '2026-10-03T19:00:00Z',
    '2026-10-06T19:00:00Z',
    '2026-10-08T19:00:00Z',
  );

  it('counts attendance and reports the most recent class attended', () => {
    const summary = summarizeAttendance(
      held,
      records(
        [
          ['c0', 'PRESENT'],
          ['c1', 'PRESENT'],
          ['c3', 'LATE'],
        ],
        held,
      ),
    );
    expect(summary.attended).toBe(3);
    expect(summary.classesHeld).toBe(4);
    expect(summary.rate).toBe(0.75);
    expect(summary.lastAttendedAt).toBe(at('2026-10-08T19:00:00Z').toISOString());
  });

  it('treats a missing record as a miss, not as unknown', () => {
    // A coach who ticks only the people in the room still produces a meaningful rate.
    const summary = summarizeAttendance(held, records([['c0', 'PRESENT']], held));
    expect(summary.attended).toBe(1);
    expect(summary.rate).toBe(0.25);
  });

  it('removes EXCUSED classes from the denominator', () => {
    // An injured athlete cleared to be away should not watch their rate rot.
    const summary = summarizeAttendance(
      held,
      records(
        [
          ['c0', 'PRESENT'],
          ['c1', 'EXCUSED'],
          ['c2', 'EXCUSED'],
          ['c3', 'PRESENT'],
        ],
        held,
      ),
    );
    expect(summary.attended).toBe(2);
    expect(summary.excused).toBe(2);
    expect(summary.rate).toBe(1); // 2 of 2 countable classes
  });

  it('returns rate 0 rather than NaN when no classes were held', () => {
    expect(summarizeAttendance([], new Map())).toEqual({
      classesHeld: 0,
      attended: 0,
      excused: 0,
      rate: 0,
      lastAttendedAt: null,
      streak: 0,
    });
  });

  it('returns rate 0 when every class was excused', () => {
    const summary = summarizeAttendance(held, records([['c0', 'EXCUSED'], ['c1', 'EXCUSED'], ['c2', 'EXCUSED'], ['c3', 'EXCUSED']], held));
    expect(summary.rate).toBe(0);
    expect(summary.classesHeld).toBe(4);
  });

  describe('streak', () => {
    it('counts consecutive most-recent classes attended', () => {
      const summary = summarizeAttendance(
        held,
        records(
          [
            ['c1', 'PRESENT'],
            ['c2', 'PRESENT'],
            ['c3', 'PRESENT'],
          ],
          held,
        ),
      );
      expect(summary.streak).toBe(3);
    });

    it('breaks on the most recent miss, not on an older one', () => {
      const summary = summarizeAttendance(
        held,
        records(
          [
            ['c0', 'PRESENT'],
            ['c1', 'PRESENT'],
            ['c3', 'PRESENT'],
          ],
          held,
        ),
      );
      // c3 attended, c2 missed -> streak of 1.
      expect(summary.streak).toBe(1);
    });

    it('is zero when the latest class was missed', () => {
      const summary = summarizeAttendance(held, records([['c0', 'PRESENT'], ['c1', 'PRESENT']], held));
      expect(summary.streak).toBe(0);
    });

    it('skips over an excused class without breaking the streak', () => {
      const summary = summarizeAttendance(
        held,
        records(
          [
            ['c1', 'PRESENT'],
            ['c2', 'EXCUSED'],
            ['c3', 'PRESENT'],
          ],
          held,
        ),
      );
      expect(summary.streak).toBe(2);
    });

    it('counts an ABSENT record as a break, same as no record', () => {
      const summary = summarizeAttendance(held, records([['c3', 'ABSENT'], ['c2', 'PRESENT']], held));
      expect(summary.streak).toBe(0);
    });
  });
});

describe('tallyClass', () => {
  it('splits a class into attended, absent and unmarked', () => {
    expect(tallyClass(['PRESENT', 'LATE', 'ABSENT', 'EXCUSED'], 10)).toEqual({
      attended: 2,
      absent: 2,
      unmarked: 6,
    });
  });

  it('reports everyone unmarked for an untouched class', () => {
    expect(tallyClass([], 12)).toEqual({ attended: 0, absent: 0, unmarked: 12 });
  });

  it('never reports negative unmarked when records outnumber the roster', () => {
    // Someone marked present can later leave the academy, shrinking the roster.
    expect(tallyClass(['PRESENT', 'PRESENT', 'PRESENT'], 2).unmarked).toBe(0);
  });
});
