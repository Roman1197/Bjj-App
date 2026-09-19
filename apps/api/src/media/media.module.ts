import { Module } from '@nestjs/common';
import { CloudflareStreamProvider } from './cloudflare-stream.provider';
import { MediaController } from './media.controller';
import { MEDIA_PROVIDER } from './media.provider';
import { MediaService } from './media.service';

@Module({
  controllers: [MediaController],
  providers: [
    MediaService,
    CloudflareStreamProvider,
    { provide: MEDIA_PROVIDER, useExisting: CloudflareStreamProvider },
  ],
  exports: [MediaService],
})
export class MediaModule {}
