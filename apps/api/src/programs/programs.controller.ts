import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import { z } from 'zod';
import { cursorQuerySchema } from '@bjj/shared';
import { CurrentUser, OptionalUser } from '../auth/decorators/current-user.decorator';
import { Public } from '../auth/decorators/public.decorator';
import type { AuthenticatedUser } from '../auth/types';
import { ZodBody, ZodQuery } from '../common/pipes/zod-validation.pipe';
import { ProgramsService } from './programs.service';

const programQuerySchema = cursorQuerySchema.extend({ academyId: z.uuid().optional() });

@Controller('programs')
export class ProgramsController {
  constructor(private readonly programs: ProgramsService) {}

  @Public()
  @Get()
  list(
    @Query(new ZodQuery(programQuerySchema)) query: typeof programQuerySchema._output,
    @OptionalUser() user: AuthenticatedUser | null,
  ) {
    return this.programs.list(query, user?.id ?? null);
  }

  @Public()
  @Get(':slug')
  detail(@Param('slug') slug: string, @OptionalUser() user: AuthenticatedUser | null) {
    return this.programs.detail(slug, user?.id ?? null);
  }

  @Post(':programId/enroll')
  enroll(
    @Param('programId', ParseUUIDPipe) programId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.programs.enroll(programId, user.id);
  }
}
