import { Body, Controller, Get, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  createUploadSchema,
  type CreateUploadInput,
  type PlaybackTicket,
  type PreviewTicket,
  type UploadIntent,
} from '@bjj/shared';
import { CurrentUser, OptionalUser } from '../auth/decorators/current-user.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import type { AuthenticatedUser } from '../auth/types';
import { ZodBody } from '../common/pipes/zod-validation.pipe';
import { MediaService } from './media.service';

@Controller('media')
export class MediaController {
  constructor(private readonly media: MediaService) {}

  @Roles('CREATOR', 'ADMIN')
  @UseGuards(RolesGuard)
  @Post('uploads')
  createUpload(
    @Body(new ZodBody(createUploadSchema)) body: CreateUploadInput,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<UploadIntent> {
    return this.media.createUpload(body, user.id);
  }

  /**
   * Public so an anonymous visitor can watch free content and previews. The response is a
   * preview ticket, not a playback ticket, whenever the caller's tier is insufficient.
   */
  @Public()
  @Throttle({ default: { limit: 60, ttl: 3_600_000 } })
  @Get(':videoId/playback')
  playback(
    @Param('videoId', ParseUUIDPipe) videoId: string,
    @OptionalUser() user: AuthenticatedUser | null,
  ): Promise<PlaybackTicket | PreviewTicket> {
    return this.media.getPlayback(videoId, user?.id ?? null);
  }
}
