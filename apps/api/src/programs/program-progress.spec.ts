import { nextLesson, programProgress, type ProgramDetail, type ProgramLesson } from '@bjj/shared';

function lesson(overrides: Partial<ProgramLesson> = {}): ProgramLesson {
  return {
    id: 'l1',
    title: 'Lesson',
    drillReps: null,
    drillMinutes: null,
    durationSeconds: 300,
    thumbnailUrl: null,
    technique: null,
    videoId: 'v1',
    isUnlocked: true,
    isPreview: false,
    notes: null,
    isCompleted: false,
    ...overrides,
  };
}

function program(moduleLessons: ProgramLesson[][]): ProgramDetail {
  return {
    id: 'p1',
    slug: 'guard-retention',
    title: 'Guard Retention',
    subtitle: null,
    description: null,
    coverUrl: null,
    level: 'INTERMEDIATE',
    ruleset: 'BOTH',
    accessTier: 'PRO',
    isUnlocked: true,
    unlocksAt: null,
    standaloneSku: null,
    coach: null,
    enrollment: null,
    modules: moduleLessons.map((lessons, i) => ({
      id: `m${i}`,
      title: `Module ${i}`,
      summary: null,
      lessons,
    })),
  };
}

describe('programProgress', () => {
  it('counts completed lessons across every module', () => {
    const p = program([
      [lesson({ id: 'a', isCompleted: true }), lesson({ id: 'b' })],
      [lesson({ id: 'c', isCompleted: true }), lesson({ id: 'd' })],
    ]);
    expect(programProgress(p)).toEqual({ completed: 2, total: 4, ratio: 0.5 });
  });

  it('reports zero rather than NaN for an empty program', () => {
    // A program with no lessons yet must not render "NaN%" or divide by zero.
    expect(programProgress(program([]))).toEqual({ completed: 0, total: 0, ratio: 0 });
    expect(programProgress(program([[]]))).toEqual({ completed: 0, total: 0, ratio: 0 });
  });

  it('reaches ratio 1 when everything is done', () => {
    const p = program([[lesson({ id: 'a', isCompleted: true })]]);
    expect(programProgress(p).ratio).toBe(1);
  });
});

describe('nextLesson', () => {
  it('returns the first incomplete unlocked lesson, in module order', () => {
    const p = program([
      [lesson({ id: 'a', isCompleted: true })],
      [lesson({ id: 'b', isCompleted: true }), lesson({ id: 'c' }), lesson({ id: 'd' })],
    ]);
    expect(nextLesson(p)?.id).toBe('c');
  });

  it('skips locked lessons so Continue never opens a paywall', () => {
    const p = program([
      [lesson({ id: 'locked', isUnlocked: false }), lesson({ id: 'free', isPreview: true })],
    ]);
    expect(nextLesson(p)?.id).toBe('free');
  });

  it('falls back to the first playable lesson once everything is complete', () => {
    // Finishing a program should leave Continue as a rewatch, not a dead button.
    const p = program([[lesson({ id: 'a', isCompleted: true }), lesson({ id: 'b', isCompleted: true })]]);
    expect(nextLesson(p)?.id).toBe('a');
  });

  it('returns null when nothing is playable at all', () => {
    const p = program([[lesson({ id: 'a', isUnlocked: false })]]);
    expect(nextLesson(p)).toBeNull();
  });
});
