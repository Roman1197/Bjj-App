import { assignmentTitle, isOverdue, OPEN_STATUSES } from './assignment-view';

const NOW = new Date('2026-10-08T12:00:00Z');
const hoursFrom = (h: number) => new Date(NOW.getTime() + h * 3_600_000);

describe('isOverdue', () => {
  it('is false with no due date', () => {
    expect(isOverdue(null, 'ASSIGNED', NOW)).toBe(false);
  });

  it('is true once the due date has passed and the work is open', () => {
    expect(isOverdue(hoursFrom(-1), 'ASSIGNED', NOW)).toBe(true);
    expect(isOverdue(hoursFrom(-1), 'IN_PROGRESS', NOW)).toBe(true);
  });

  it('is false before the due date', () => {
    expect(isOverdue(hoursFrom(1), 'ASSIGNED', NOW)).toBe(false);
  });

  it('never marks finished work overdue', () => {
    // Completing late is not a standing failure the coach should keep seeing in red.
    expect(isOverdue(hoursFrom(-100), 'COMPLETED', NOW)).toBe(false);
    expect(isOverdue(hoursFrom(-100), 'SKIPPED', NOW)).toBe(false);
  });

  it('accepts an ISO string as well as a Date', () => {
    expect(isOverdue(hoursFrom(-1).toISOString(), 'ASSIGNED', NOW)).toBe(true);
  });
});

describe('assignmentTitle', () => {
  it('prefers the technique, then the program', () => {
    expect(assignmentTitle({ technique: { name: 'Armbar' }, program: { title: 'Guard' } })).toBe('Armbar');
    expect(assignmentTitle({ technique: null, program: { title: 'Guard' } })).toBe('Guard');
  });

  it('falls back rather than rendering "undefined" to a coach', () => {
    expect(assignmentTitle({ technique: null, program: null })).toBe('Assignment');
    expect(assignmentTitle({})).toBe('Assignment');
  });
});

describe('OPEN_STATUSES', () => {
  it('covers exactly the statuses that still need work', () => {
    expect(OPEN_STATUSES).toEqual(['ASSIGNED', 'IN_PROGRESS']);
  });
});
