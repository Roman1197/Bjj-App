import type { AssignmentStatus } from '@bjj/shared';

/**
 * Overdue is a *view* concern, computed on read — never a stored status. A cron job that
 * flipped rows to OVERDUE would fight every timezone and every coach who extends a deadline.
 */
export function isOverdue(
  dueAt: Date | string | null,
  status: AssignmentStatus,
  now: Date = new Date(),
): boolean {
  if (dueAt === null) return false;
  if (status === 'COMPLETED' || status === 'SKIPPED') return false;
  return new Date(dueAt).getTime() < now.getTime();
}

/** One label whether the assignment points at a technique or a whole program. */
export function assignmentTitle(input: {
  technique?: { name: string } | null;
  program?: { title: string } | null;
}): string {
  return input.technique?.name ?? input.program?.title ?? 'Assignment';
}

export const OPEN_STATUSES: AssignmentStatus[] = ['ASSIGNED', 'IN_PROGRESS'];
