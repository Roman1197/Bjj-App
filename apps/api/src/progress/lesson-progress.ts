/** A lesson counts as done at 90% watched — chasing the last few seconds annoys users. */
export const COMPLETION_RATIO = 0.9;

export interface StoredProgress {
  secondsWatched: number;
  completedAt: Date | null;
}

/**
 * Merges a reported watch position with what is already stored.
 *
 * The furthest point reached wins, so seeking backwards — or a stale report arriving after a
 * newer one, which the app's interval makes likely — never erases progress. Completion is
 * sticky and judged against that furthest point, not against the last number sent.
 */
export function resolveProgress(
  reported: { secondsWatched: number; completed: boolean },
  stored: StoredProgress | null,
  durationSeconds: number | null,
): { secondsWatched: number; completed: boolean } {
  const secondsWatched = Math.max(reported.secondsWatched, stored?.secondsWatched ?? 0);
  const completed =
    stored?.completedAt != null ||
    reported.completed ||
    (durationSeconds !== null &&
      durationSeconds > 0 &&
      secondsWatched >= durationSeconds * COMPLETION_RATIO);

  return { secondsWatched, completed };
}
