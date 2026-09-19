/**
 * Coaches scan a roster for "who has gone quiet", so elapsed time is the useful unit —
 * not a date they have to subtract in their head.
 */
export function timeAgo(iso: string | null, now: Date = new Date()): string {
  if (iso === null) return 'never';

  const elapsedMs = now.getTime() - new Date(iso).getTime();
  const days = Math.floor(elapsedMs / 86_400_000);

  if (elapsedMs < 0) return 'just now'; // clock skew between phone and server
  if (days === 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days}d ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  if (days < 365) return `${Math.floor(days / 30)}mo ago`;
  return `${Math.floor(days / 365)}y ago`;
}

/** Due dates read better forwards: "in 3 days", "2 days late". */
export function dueLabel(iso: string | null, now: Date = new Date()): string | null {
  if (iso === null) return null;

  const deltaMs = new Date(iso).getTime() - now.getTime();
  const days = Math.round(Math.abs(deltaMs) / 86_400_000);

  if (deltaMs < 0) return days === 0 ? 'due today' : `${days}d late`;
  if (days === 0) return 'due today';
  if (days === 1) return 'due tomorrow';
  return `due in ${days}d`;
}

export function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}
