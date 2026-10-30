import { formatMinute, parseTime } from './timetable';

describe('parseTime', () => {
  it('reads the ways coaches write a time', () => {
    expect(parseTime('18:30')).toBe(1110);
    expect(parseTime('1830')).toBe(1110);
    expect(parseTime('18.30')).toBe(1110);
    expect(parseTime('18h30')).toBe(1110);
    expect(parseTime('6:30')).toBe(390);
    expect(parseTime(' 7 ')).toBe(420);
    expect(parseTime('00:00')).toBe(0);
  });

  it('refuses what is not a time, rather than saving midnight', () => {
    expect(parseTime('')).toBeNull();
    expect(parseTime('evening')).toBeNull();
    expect(parseTime('24:00')).toBeNull();
    expect(parseTime('18:60')).toBeNull();
    expect(parseTime('18:3')).toBeNull();
  });
});

describe('formatMinute', () => {
  it('pads both halves', () => {
    expect(formatMinute(1110)).toBe('18:30');
    expect(formatMinute(65)).toBe('01:05');
  });

  it('round-trips with parseTime', () => {
    for (const minute of [0, 59, 390, 1110, 1439]) {
      expect(parseTime(formatMinute(minute))).toBe(minute);
    }
  });
});
