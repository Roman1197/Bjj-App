import { COMPLETION_RATIO, resolveProgress, type StoredProgress } from './lesson-progress';

function stored(secondsWatched: number, completedAt: Date | null = null): StoredProgress {
  return { secondsWatched, completedAt };
}

describe('resolveProgress', () => {
  it('stores the reported position when nothing is stored yet', () => {
    expect(resolveProgress({ secondsWatched: 42, completed: false }, null, 600)).toEqual({
      secondsWatched: 42,
      completed: false,
    });
  });

  it('keeps the furthest point reached when the athlete rewinds', () => {
    // Seeking back to re-watch a detail must not erase progress already earned.
    expect(
      resolveProgress({ secondsWatched: 30, completed: false }, stored(400), 600).secondsWatched,
    ).toBe(400);
  });

  it('ignores a stale report that arrives after a newer one', () => {
    // The app reports on an interval AND on unmount, so out-of-order arrivals are normal.
    expect(
      resolveProgress({ secondsWatched: 100, completed: false }, stored(250), 600).secondsWatched,
    ).toBe(250);
  });

  it('completes at the ratio, judged on the furthest point not the last report', () => {
    const duration = 600;
    const threshold = duration * COMPLETION_RATIO;
    expect(resolveProgress({ secondsWatched: threshold, completed: false }, null, duration).completed).toBe(true);
    expect(resolveProgress({ secondsWatched: threshold - 1, completed: false }, null, duration).completed).toBe(false);
    // Watched to the end, then rewound to the start before leaving — still done.
    expect(
      resolveProgress({ secondsWatched: 5, completed: false }, stored(threshold), duration).completed,
    ).toBe(true);
  });

  it('keeps a completion sticky once earned', () => {
    const already = stored(600, new Date('2026-01-01'));
    expect(resolveProgress({ secondsWatched: 1, completed: false }, already, 600).completed).toBe(true);
  });

  it('honours an explicit mark-as-done regardless of position', () => {
    expect(resolveProgress({ secondsWatched: 0, completed: true }, null, 600).completed).toBe(true);
  });

  it('never auto-completes without a known duration', () => {
    // A video still processing has no duration; guessing would mark lessons done unwatched.
    expect(resolveProgress({ secondsWatched: 9999, completed: false }, null, null).completed).toBe(false);
    expect(resolveProgress({ secondsWatched: 9999, completed: false }, null, 0).completed).toBe(false);
  });
});
