/**
 * Wall-clock arithmetic for the timetable. A slot says "Mondays at 18:00" in the gym's own time
 * zone, and that has to stay 18:00 on the gym's clock through every daylight-saving change —
 * so nothing here stores or adds a fixed UTC offset. Plain Intl, no date library.
 */

/** A calendar date in the gym's zone, as YYYY-MM-DD. */
export type LocalDate = string;

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
    return true;
  } catch {
    return false;
  }
}

/** The calendar date it is right now (or at `at`) in the given zone. */
export function localDateIn(timeZone: string, at: Date = new Date()): LocalDate {
  const { year, month, day } = partsIn(timeZone, at);
  return `${year}-${pad(month)}-${pad(day)}`;
}

/** ISO weekday of a calendar date: 1 = Monday … 7 = Sunday. */
export function weekdayOf(date: LocalDate): number {
  const { y, m, d } = parseDate(date);
  const sunday0 = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return sunday0 === 0 ? 7 : sunday0;
}

export function addDays(date: LocalDate, days: number): LocalDate {
  const { y, m, d } = parseDate(date);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/**
 * The instant at which the gym's clock reads `minute` minutes past midnight on `date`.
 *
 * Twice a year that is awkward. In the spring gap (02:30 does not exist) it moves forward by
 * the length of the gap, to 03:30; in the autumn overlap (01:30 happens twice) it takes the
 * first. That is what Temporal's default "compatible" disambiguation does.
 */
export function zonedTimeToUtc(date: LocalDate, minute: number, timeZone: string): Date {
  const { y, m, d } = parseDate(date);
  const asIfUtc = Date.UTC(y, m - 1, d, Math.floor(minute / 60), minute % 60);

  // Offset before and after the guess: they differ only when a transition falls in between.
  const first = asIfUtc - offsetAt(timeZone, asIfUtc);
  const second = asIfUtc - offsetAt(timeZone, first);
  if (first === second) return new Date(first);

  // The wall time either never happens (gap) or happens twice (overlap). Whichever candidate
  // actually reads as the requested time is the answer; the earlier one wins an overlap.
  const reads = [first, second]
    .filter((t) => offsetAt(timeZone, t) === asIfUtc - t)
    .sort((a, b) => a - b);
  if (reads.length > 0) return new Date(reads[0]!);

  // A gap: nothing reads as that time. The later candidate is the requested time pushed
  // forward by the gap's length.
  return new Date(Math.max(first, second));
}

/** [start, end) of a calendar date in the gym's zone, as instants. */
export function dayBounds(date: LocalDate, timeZone: string): { start: Date; end: Date } {
  return {
    start: zonedTimeToUtc(date, 0, timeZone),
    end: zonedTimeToUtc(addDays(date, 1), 0, timeZone),
  };
}

/** The local hour at an instant, for titling a class by time of day as the gym sees it. */
export function localHourIn(timeZone: string, at: Date): number {
  return partsIn(timeZone, at).hour;
}

/** "18:30" from minutes past midnight. */
export function formatMinute(minute: number): string {
  return `${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`;
}

/** Milliseconds the zone is ahead of UTC at the given instant. */
function offsetAt(timeZone: string, epochMs: number): number {
  const p = partsIn(timeZone, new Date(epochMs));
  const wall = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return wall - Math.floor(epochMs / 1000) * 1000;
}

const formatters = new Map<string, Intl.DateTimeFormat>();

function partsIn(timeZone: string, at: Date) {
  let format = formatters.get(timeZone);
  if (!format) {
    format = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    });
    formatters.set(timeZone, format);
  }
  const parts = format.formatToParts(at);
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value);
  return {
    year: value('year'),
    month: value('month'),
    day: value('day'),
    hour: value('hour'),
    minute: value('minute'),
    second: value('second'),
  };
}

function parseDate(date: LocalDate) {
  const match = DATE_RE.exec(date);
  if (!match) throw new RangeError(`Not a YYYY-MM-DD date: ${date}`);
  return { y: Number(match[1]), m: Number(match[2]), d: Number(match[3]) };
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}
