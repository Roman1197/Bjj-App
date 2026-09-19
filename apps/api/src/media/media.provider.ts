import type { AccessTier } from '@bjj/shared';

export interface DirectUpload {
  providerId: string;
  uploadUrl: string;
  expiresAt: Date;
}

export interface SignedPlayback {
  hlsUrl: string;
  expiresAt: Date;
}

/**
 * Provider-shaped, not Cloudflare-shaped. Moving to Mux or self-hosted HLS later is one
 * adapter, not a refactor of every call site.
 */
export interface MediaProvider {
  readonly name: string;
  createDirectUpload(input: {
    maxDurationSeconds: number;
    creatorId: string;
  }): Promise<DirectUpload>;
  signPlayback(input: {
    playbackId: string;
    userId: string;
    ttlSeconds: number;
    tier: AccessTier;
  }): Promise<SignedPlayback>;
  deleteAsset(providerId: string): Promise<void>;
}

export const MEDIA_PROVIDER = Symbol('MEDIA_PROVIDER');
