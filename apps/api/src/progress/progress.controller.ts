import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Put, Query } from '@nestjs/common';
import {
  createTrainingSessionSchema,
  lessonProgressSchema,
  trainingSessionQuerySchema,
  type CreateTrainingSessionInput,
  type LessonProgressInput,
  type TrainingStats,
} from '@bjj/shared';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/types';
import { ZodBody, ZodQuery } from '../common/pipes/zod-validation.pipe';
import { ProgressService } from './progress.service';

@Controller()
export class ProgressController {
  constructor(private readonly progress: ProgressService) {}

  @Post('training/sessions')
  logSession(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodBody(createTrainingSessionSchema)) body: CreateTrainingSessionInput,
  ) {
    return this.progress.logSession(user.id, body);
  }

  @Get('training/sessions')
  listSessions(
    @CurrentUser() user: AuthenticatedUser,
    @Query(new ZodQuery(trainingSessionQuerySchema)) query: typeof trainingSessionQuerySchema._output,
  ) {
    return this.progress.listSessions(user.id, query);
  }

  @Get('training/stats')
  stats(@CurrentUser() user: AuthenticatedUser): Promise<TrainingStats> {
    return this.progress.stats(user.id);
  }

  @Put('lessons/:lessonId/progress')
  updateLessonProgress(
    @CurrentUser() user: AuthenticatedUser,
    @Param('lessonId', ParseUUIDPipe) lessonId: string,
    @Body(new ZodBody(lessonProgressSchema)) body: LessonProgressInput,
  ) {
    return this.progress.updateLessonProgress(user.id, lessonId, body);
  }
}
