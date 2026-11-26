import {
  addDays,
  dayBounds,
  formatMinute,
  isValidTimeZone,
  localDateIn,
  localHourIn,
  weekdayOf,
  zonedTimeToUtc,
} from './timetable-math';

const at = (iso: string) => new Date(iso);
const EVENING = 18 * 60; // 18:00

describe('zonedTimeToUtc', () => {
  it('is the same instant in UTC', () => {
    expect(zonedTimeToUtc('2026-06-01', EVENING, 'UTC').toISOString()).toBe(
      '2026-06-01T18:00:00.000Z',
    );
  });

  it('keeps 18:00 on the gym clock either side of a daylight-saving change', () => {
    // New York: EST (UTC-5) until 8 March 2026, EDT (UTC-4) after.
    expect(zonedTimeToUtc('2026-03-02', EVENING, 'America/New_York').toISOString()).toBe(
      '2026-03-02T23:00:00.000Z',
    );
    expect(zonedTimeToUtc('2026-03-09', EVENING, 'America/New_York').toISOString()).toBe(
      '2026-03-09T22:00:00.000Z',
    );
  });

  it('works south of the equator, where the clocks change the other way', () => {
    // Sydney leaves daylight saving (UTC+11 → UTC+10) on 5 April 2026.
    expect(zonedTimeToUtc('2026-04-04', EVENING, 'Australia/Sydney').toISOString()).toBe(
      '2026-04-04T07:00:00.000Z',
    );
    expect(zonedTimeToUtc('2026-04-06', EVENING, 'Australia/Sydney').toISOString()).toBe(
      '2026-04-06T08:00:00.000Z',
    );
  });

  it('works on a whole-hour-offset zone with no daylight saving', () => {
    expect(zonedTimeToUtc('2026-01-15', 7 * 60, 'America/Sao_Paulo').toISOString()).toBe(
      '2026-01-15T10:00:00.000Z',
    );
  });

  it('works on a zone with a half-hour offset', () => {
    expect(zonedTimeToUtc('2026-01-15', 19 * 60 + 30, 'Asia/Kolkata').toISOString()).toBe(
      '2026-01-15T14:00:00.000Z',
    );
  });

  it('pushes a time that does not exist (spring gap) forward by the gap', () => {
    // 02:30 never happens in New York on 8 March 2026: 02:00 EST jumps to 03:00 EDT. The
    // class lands at 03:30 EDT, as Temporal's default disambiguation would put it.
    expect(zonedTimeToUtc('2026-03-08', 2 * 60 + 30, 'America/New_York').toISOString()).toBe(
      '2026-03-08T07:30:00.000Z',
    );
  });

  it('takes the first of a time that happens twice (autumn overlap)', () => {
    // 01:30 happens at 05:30Z (EDT) and again at 06:30Z (EST) on 1 November 2026.
    expect(zonedTimeToUtc('2026-11-01', 90, 'America/New_York').toISOString()).toBe(
      '2026-11-01T05:30:00.000Z',
    );
  });
});

describe('calendar helpers', () => {
  it('reads the date as the gym sees it, not as UTC does', () => {
    // 02:00 UTC on 2 June is still the evening of 1 June in New York.
    expect(localDateIn('America/New_York', at('2026-06-02T02:00:00Z'))).toBe('2026-06-01');
    expect(localDateIn('UTC', at('2026-06-02T02:00:00Z'))).toBe('2026-06-02');
  });

  it('numbers weekdays Monday 1 to Sunday 7', () => {
    expect(weekdayOf('2026-10-26')).toBe(1); // a Monday
    expect(weekdayOf('2026-11-01')).toBe(7); // a Sunday
  });

  it('adds days across a month and a year', () => {
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('gives a 23-hour day when the clocks go forward', () => {
    const { start, end } = dayBounds('2026-03-08', 'America/New_York');
    expect(start.toISOString()).toBe('2026-03-08T05:00:00.000Z');
    expect((end.getTime() - start.getTime()) / 3_600_000).toBe(23);
  });

  it('reads the local hour, for titling a class', () => {
    expect(localHourIn('America/New_York', at('2026-06-01T22:00:00Z'))).toBe(18);
  });

  it('formats minutes past midnight', () => {
    expect(formatMinute(18 * 60 + 5)).toBe('18:05');
    expect(formatMinute(0)).toBe('00:00');
  });

  it('rejects a made-up time zone', () => {
    expect(isValidTimeZone('Europe/London')).toBe(true);
    expect(isValidTimeZone('Mars/Olympus_Mons')).toBe(false);
  });
});
