import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import type {
  AccessTier,
  CreateUploadInput,
  PlaybackTicket,
  PreviewTicket,
  UploadIntent,
} from '@bjj/shared';
import { APP_CONFIG } from '../common/config/config.module';
import type { AppConfig } from '../common/config/config.schema';
import { PrismaService } from '../common/prisma/prisma.service';
import { isPlayable, isPlayableWithPurchase, unlocksAt } from '../entitlements/content-access';
import { EntitlementsService } from '../entitlements/entitlements.service';
import { MEDIA_PROVIDER, type MediaProvider } from './media.provider';

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly entitlements: EntitlementsService,
    @Inject(MEDIA_PROVIDER) private readonly provider: MediaProvider,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /** Bytes go client → Cloudflare directly. The API only hands out a one-time URL. */
  async createUpload(input: CreateUploadInput, userId: string): Promise<UploadIntent> {
    const upload = await this.provider.createDirectUpload({
      maxDurationSeconds: input.durationSeconds,
      creatorId: userId,
    });

    const video = await this.prisma.video.create({
      data: {
        provider: this.provider.name,
        providerId: upload.providerId,
        status: 'PENDING',
        uploadedById: userId,
      },
      select: { id: true },
    });

    return {
      videoId: video.id,
      uploadUrl: upload.uploadUrl,
      expiresAt: upload.expiresAt.toISOString(),
    };
  }

  /**
   * The enforcement point for every paid video. Returns a playback ticket only when the
   * caller's tier opens the *content that owns this video*, otherwise a preview ticket.
   */
  async getPlayback(videoId: string, userId: string | null): Promise<PlaybackTicket | PreviewTicket> {
    const video = await this.prisma.video.findUnique({
      where: { id: videoId },
      select: {
        id: true,
        playbackId: true,
        status: true,
        durationSeconds: true,
        thumbnailUrl: true,
        previewUrl: true,
        captionsUrl: true,
        techniques: {
          select: {
            accessTier: true,
            publishedAt: true,
            earlyAccessFrom: true,
            earlyAccessTier: true,
          },
        },
        lessons: {
          select: {
            isPreview: true,
            module: {
              select: {
                program: {
                  select: {
                    id: true,
                    accessTier: true,
                    publishedAt: true,
                    earlyAccessFrom: true,
                    earlyAccessTier: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!video || video.status !== 'READY' || !video.playbackId) {
      throw new NotFoundException('Video not available');
    }

    const tier = await this.entitlements.effectiveTier(userId);
    const now = new Date();

    // A video may be reachable through several owners (a technique and a program lesson).
    // If ANY owner grants access, play it; that is the intuitive behaviour for buyers.
    const owners = [
      ...video.techniques,
      ...video.lessons.map((l) => l.module.program),
    ];
    const freeSampleLesson = video.lessons.some((l) => l.isPreview);

    // A program bought outright unlocks its lessons, but still through the release rule —
    // isPlayableWithPurchase keeps an early-access window from being bypassed by a purchase.
    const purchasedProgramIds =
      userId === null ? [] : (await this.entitlements.summarize(userId)).unlockedProgramIds;
    const lessonProgramAllowed = video.lessons.some((l) =>
      isPlayableWithPurchase(
        l.module.program,
        tier,
        purchasedProgramIds.includes(l.module.program.id),
        now,
      ),
    );

    const allowed =
      freeSampleLesson ||
      lessonProgramAllowed ||
      owners.some((owner) => isPlayable(owner, tier, now)) ||
      owners.length === 0; // orphan video (avatar clip, promo) — nothing to gate on

    if (!allowed) {
      const blocking = owners[0];
      const opensAt = blocking ? unlocksAt(blocking, tier, now) : null;
      return {
        videoId: video.id,
        previewUrl: video.previewUrl,
        // When the block is the clock rather than the tier, the tier that opens it now is the
        // early-access one — saying "PRO" to a PRO member would be nonsense.
        requiredTier: requiredTierFor(blocking, opensAt !== null),
        unlocksAt: opensAt,
      };
    }

    const signed = await this.provider.signPlayback({
      playbackId: video.playbackId,
      // Free content is playable without an account, which is what the public catalogue
      // promises. There is no identity to bind the token to, and nothing to trace.
      userId: userId ?? 'anonymous',
      ttlSeconds: this.config.PLAYBACK_TICKET_TTL_SECONDS,
      tier,
    });

    return {
      videoId: video.id,
      hlsUrl: signed.hlsUrl,
      expiresAt: signed.expiresAt.toISOString(),
      thumbnailUrl: video.thumbnailUrl,
      durationSeconds: video.durationSeconds,
      captionsUrl: video.captionsUrl,
    };
  }

  /** Cloudflare webhook: the only writer of READY state and playback metadata. */
  async markReady(input: {
    providerId: string;
    playbackId: string;
    durationSeconds: number | null;
    thumbnailUrl: string | null;
  }): Promise<void> {
    const updated = await this.prisma.video.updateMany({
      where: { providerId: input.providerId },
      data: {
        status: 'READY',
        playbackId: input.playbackId,
        durationSeconds: input.durationSeconds,
        thumbnailUrl: input.thumbnailUrl,
      },
    });
    if (updated.count === 0) {
      this.logger.warn(`Webhook for unknown video asset ${input.providerId}`);
    }
  }
}

/**
 * Which tier the viewer needs, for the paywall copy. PreviewTicket only ever offers a paid
 * tier, so a FREE-tier owner blocked by nothing sensible falls back to PRO rather than
 * claiming a free item needs paying for.
 */
function requiredTierFor(
  blocking: { accessTier: AccessTier; earlyAccessTier: AccessTier } | undefined,
  blockedByClock: boolean,
): 'PRO' | 'ELITE' {
  if (!blocking) return 'PRO';
  const tier = blockedByClock ? blocking.earlyAccessTier : blocking.accessTier;
  return tier === 'ELITE' ? 'ELITE' : 'PRO';
}
