import { Inject, Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { SignJWT, importPKCS8 } from 'jose';
import type { AccessTier } from '@bjj/shared';
import { APP_CONFIG } from '../common/config/config.module';
import type { AppConfig } from '../common/config/config.schema';
import type { DirectUpload, MediaProvider, SignedPlayback } from './media.provider';

const API_BASE = 'https://api.cloudflare.com/client/v4';

@Injectable()
export class CloudflareStreamProvider implements MediaProvider {
  readonly name = 'cloudflare';
  private readonly logger = new Logger(CloudflareStreamProvider.name);

  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  async createDirectUpload(input: {
    maxDurationSeconds: number;
    creatorId: string;
  }): Promise<DirectUpload> {
    const { CF_ACCOUNT_ID, CF_STREAM_TOKEN } = this.requireStreamConfig();

    const response = await fetch(`${API_BASE}/accounts/${CF_ACCOUNT_ID}/stream/direct_upload`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${CF_STREAM_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        maxDurationSeconds: input.maxDurationSeconds,
        // Every asset requires a signed token to play — no public URLs for paid content.
        requireSignedURLs: true,
        creator: input.creatorId,
        expiry: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
      }),
    });

    const body = (await response.json()) as {
      success: boolean;
      errors?: unknown;
      result?: { uid: string; uploadURL: string };
    };

    if (!response.ok || !body.success || !body.result) {
      this.logger.error(`Stream direct_upload failed: ${JSON.stringify(body.errors ?? {})}`);
      throw new InternalServerErrorException('Could not start upload');
    }

    return {
      providerId: body.result.uid,
      uploadUrl: body.result.uploadURL,
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
    };
  }

  /**
   * Signs a short-lived playback token bound to the requesting user, so a leaked URL is both
   * useless within hours and traceable back to the account that leaked it.
   */
  async signPlayback(input: {
    playbackId: string;
    userId: string;
    ttlSeconds: number;
    tier: AccessTier;
  }): Promise<SignedPlayback> {
    const keyId = this.config.CF_STREAM_SIGNING_KEY_ID;
    const pem = this.config.CF_STREAM_SIGNING_KEY_PEM;
    if (!keyId || !pem) throw new InternalServerErrorException('Playback signing is not configured');

    const expiresAt = new Date(Date.now() + input.ttlSeconds * 1000);
    const key = await importPKCS8(pem.replace(/\\n/g, '\n'), 'RS256');

    const token = await new SignJWT({
      sub: input.playbackId,
      kid: keyId,
      accessRules: [{ type: 'any', action: 'allow' }],
      // Custom claims for forensics; Cloudflare ignores unknown ones.
      uid: input.userId,
      tier: input.tier,
    })
      .setProtectedHeader({ alg: 'RS256', kid: keyId })
      .setIssuedAt()
      .setExpirationTime(Math.floor(expiresAt.getTime() / 1000))
      .sign(key);

    return {
      hlsUrl: `https://videodelivery.net/${token}/manifest/video.m3u8`,
      expiresAt,
    };
  }

  async deleteAsset(providerId: string): Promise<void> {
    const { CF_ACCOUNT_ID, CF_STREAM_TOKEN } = this.requireStreamConfig();
    await fetch(`${API_BASE}/accounts/${CF_ACCOUNT_ID}/stream/${providerId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${CF_STREAM_TOKEN}` },
    });
  }

  private requireStreamConfig(): { CF_ACCOUNT_ID: string; CF_STREAM_TOKEN: string } {
    const { CF_ACCOUNT_ID, CF_STREAM_TOKEN } = this.config;
    if (!CF_ACCOUNT_ID || !CF_STREAM_TOKEN) {
      throw new InternalServerErrorException('Cloudflare Stream is not configured');
    }
    return { CF_ACCOUNT_ID, CF_STREAM_TOKEN };
  }
}
