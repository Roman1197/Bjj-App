import { z } from 'zod';

export const createUploadSchema = z.object({
  filename: z.string().min(1).max(200),
  /** rejected above the plan's cap so a bad upload can't burn the storage budget */
  durationSeconds: z.number().int().min(1).max(7200),
  academyId: z.uuid().optional(),
});
export type CreateUploadInput = z.infer<typeof createUploadSchema>;

export interface UploadIntent {
  videoId: string;
  uploadUrl: string;
  expiresAt: string;
}

/** Returned only after the entitlement check passes. Short-lived and bound to the caller. */
export interface PlaybackTicket {
  videoId: string;
  hlsUrl: string;
  expiresAt: string;
  thumbnailUrl: string | null;
  durationSeconds: number | null;
  captionsUrl: string | null;
}

/** What a locked item returns instead of a playback ticket. */
export interface PreviewTicket {
  videoId: string;
  previewUrl: string | null;
  requiredTier: 'PRO' | 'ELITE';
  unlocksAt: string | null;
}
