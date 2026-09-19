import { z } from 'zod';

/**
 * Query strings only carry text, and `z.coerce.boolean()` would turn the string "false"
 * into `true` (Boolean("false") === true). Parse the actual words instead.
 */
export const booleanQuery = z
  .enum(['true', 'false', '1', '0', 'yes', 'no'])
  .transform((v) => v === 'true' || v === '1' || v === 'yes');

/**
 * Cursor pagination everywhere. Offset pagination breaks as soon as content is inserted
 * between a user's page loads, which is exactly what happens on a growing catalog.
 */
export const cursorQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
export type CursorQuery = z.infer<typeof cursorQuerySchema>;

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}
