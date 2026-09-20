import { pendingAttendanceEntries, type AttendanceEdits } from '@bjj/shared';

const ROWS = [
  { userId: 'a', status: null },
  { userId: 'b', status: 'PRESENT' as const },
  { userId: 'c', status: 'ABSENT' as const },
];

function pending(edits: AttendanceEdits) {
  return pendingAttendanceEntries(ROWS, edits);
}

describe('pendingAttendanceEntries', () => {
  it('sends nothing when nothing was touched', () => {
    expect(pending({})).toEqual([]);
  });

  it('sends a newly marked athlete', () => {
    expect(pending({ a: 'PRESENT' })).toEqual([{ userId: 'a', status: 'PRESENT' }]);
  });

  it('ignores an edit that matches what the server already has', () => {
    // Tapping a name off and back on again must not queue a write.
    expect(pending({ b: 'PRESENT' })).toEqual([]);
  });

  it('sends a clear as an explicit null', () => {
    expect(pending({ b: null })).toEqual([{ userId: 'b', status: null }]);
  });

  it('does not treat an untouched null row as a clear', () => {
    // Row "a" is unmarked on the server; leaving it alone is not a change.
    expect(pending({ c: null })).toEqual([{ userId: 'c', status: null }]);
    expect(pending({}).length).toBe(0);
  });

  it('sends a changed status', () => {
    expect(pending({ c: 'LATE' })).toEqual([{ userId: 'c', status: 'LATE' }]);
  });

  it('ignores edits for athletes not on the register', () => {
    expect(pending({ ghost: 'PRESENT' })).toEqual([]);
  });

  it('collects several changes in roster order', () => {
    expect(pending({ c: 'PRESENT', a: 'LATE' })).toEqual([
      { userId: 'a', status: 'LATE' },
      { userId: 'c', status: 'PRESENT' },
    ]);
  });
});
