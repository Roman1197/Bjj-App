import { Controller, Get, Header, Param } from '@nestjs/common';
import { ContentLocale, type DrillLibraryResponse } from '@bjj/shared';
import { Public } from '../auth/decorators/public.decorator';
import { ZodQuery } from '../common/pipes/zod-validation.pipe';
import { DrillsService } from './drills.service';
import { TranslationsService } from './translations.service';

/**
 * What the app downloads that the admin site edits: the drill animations and the content
 * translations. Public, like the catalog: neither holds anything a visitor may not see.
 */
@Controller()
export class AppDataController {
  constructor(
    private readonly drills: DrillsService,
    private readonly translations: TranslationsService,
  ) {}

  @Public()
  @Get('drills')
  @Header('Cache-Control', 'public, max-age=300')
  library(): Promise<DrillLibraryResponse> {
    return this.drills.library();
  }

  @Public()
  @Get('translations/:locale')
  @Header('Cache-Control', 'public, max-age=300')
  forLocale(
    @Param('locale', new ZodQuery(ContentLocale)) locale: ContentLocale,
  ): Promise<Record<string, string>> {
    return this.translations.forLocale(locale);
  }
}
