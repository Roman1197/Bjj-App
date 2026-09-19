import type { Page } from '@bjj/shared';

/**
 * Keyset pagination over a UUIDv7 primary key. UUIDv7 is time-sortable, so `id` alone is a
 * stable cursor — no composite (createdAt, id) tuple needed.
 */
export function buildPage<T extends { id: string }>(rows: T[], limit: number): Page<T> {
  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;
  return {
    items,
    nextCursor: hasMore ? (items[items.length - 1]?.id ?? null) : null,
  };
}

/** Fetch limit+1 rows to learn whether another page exists without a second COUNT query. */
export function takeWithProbe(limit: number): number {
  return limit + 1;
}

export function cursorArgs(cursor?: string): { cursor?: { id: string }; skip?: number } {
  return cursor ? { cursor: { id: cursor }, skip: 1 } : {};
}
