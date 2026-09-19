import { Controller, Get, Param, Query } from '@nestjs/common';
import {
  techniqueQuerySchema,
  type Page,
  type TechniqueDetail,
  type TechniqueListItem,
  type TechniqueQuery,
} from '@bjj/shared';
import { OptionalUser } from '../auth/decorators/current-user.decorator';
import { Public } from '../auth/decorators/public.decorator';
import type { AuthenticatedUser } from '../auth/types';
import { ZodQuery } from '../common/pipes/zod-validation.pipe';
import { TechniquesService } from './techniques.service';

/**
 * Public on purpose: an anonymous visitor browses the library and sees exactly what a FREE
 * user sees. `@OptionalUser()` personalizes lock badges when a token is present.
 */
@Controller('techniques')
export class TechniquesController {
  constructor(private readonly techniques: TechniquesService) {}

  @Public()
  @Get()
  list(
    @Query(new ZodQuery(techniqueQuerySchema)) query: TechniqueQuery,
    @OptionalUser() user: AuthenticatedUser | null,
  ): Promise<Page<TechniqueListItem>> {
    return this.techniques.list(query, user?.id ?? null);
  }

  @Public()
  @Get(':slug')
  detail(
    @Param('slug') slug: string,
    @OptionalUser() user: AuthenticatedUser | null,
  ): Promise<TechniqueDetail> {
    return this.techniques.detail(slug, user?.id ?? null);
  }
}
