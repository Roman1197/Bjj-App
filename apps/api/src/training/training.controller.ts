import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  completePlanSessionSchema,
  generateCycleSchema,
  generateSessionSchema,
  savePlanSchema,
  trainingDrillQuerySchema,
  type CompletePlanSessionInput,
  type GenerateCycleInput,
  type GenerateSessionInput,
  type PlanListItem,
  type PlanView,
  type SavePlanInput,
  type TrainingDrillItem,
  type TrainingDrillQuery,
} from '@bjj/shared';
import { CurrentUser, OptionalUser } from '../auth/decorators/current-user.decorator';
import { Public } from '../auth/decorators/public.decorator';
import type { AuthenticatedUser } from '../auth/types';
import { ZodBody, ZodQuery } from '../common/pipes/zod-validation.pipe';
import { EntitlementGuard } from '../entitlements/entitlement.guard';
import { RequiresTier } from '../entitlements/requires-tier.decorator';
import { PlansService } from './plans.service';
import { TrainingDrillsService } from './training-drills.service';

/**
 * Warm-ups, mobility and drills. Public like the technique catalog: an anonymous visitor sees
 * what a FREE user sees, and a token personalizes the lock badges.
 */
@Controller('training-drills')
export class TrainingDrillsController {
  constructor(private readonly drills: TrainingDrillsService) {}

  @Public()
  @Get()
  list(
    @Query(new ZodQuery(trainingDrillQuerySchema)) query: TrainingDrillQuery,
    @OptionalUser() user: AuthenticatedUser | null,
  ): Promise<TrainingDrillItem[]> {
    return this.drills.list(query, user?.id ?? null);
  }

  @Public()
  @Get(':slug')
  detail(
    @Param('slug') slug: string,
    @OptionalUser() user: AuthenticatedUser | null,
  ): Promise<TrainingDrillItem> {
    return this.drills.detail(slug, user?.id ?? null);
  }
}

/**
 * The session builder. Where the paywall sits (docs/TRAINING-ENGINE.md):
 *
 *   FREE  generate and run single sessions, as many as they like
 *   PRO   save a plan, generate a multi-week cycle (including competition prep)
 *
 * Higher-tier techniques still appear inside a free session, locked: that is the upgrade
 * prompt, decided per item by content-access.ts like everywhere else.
 */
@Controller('plans')
export class PlansController {
  constructor(private readonly plans: PlansService) {}

  @Public()
  @Post('session/generate')
  @HttpCode(200)
  generateSession(
    @Body(new ZodBody(generateSessionSchema)) body: GenerateSessionInput,
    @OptionalUser() user: AuthenticatedUser | null,
  ): Promise<PlanView> {
    return this.plans.generateSession(body, user?.id ?? null);
  }

  @Post('cycle/generate')
  @HttpCode(200)
  @UseGuards(EntitlementGuard)
  @RequiresTier('PRO')
  generateCycle(
    @Body(new ZodBody(generateCycleSchema)) body: GenerateCycleInput,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<PlanView> {
    return this.plans.generateCycle(body, user.id);
  }

  @Post()
  @UseGuards(EntitlementGuard)
  @RequiresTier('PRO')
  save(
    @Body(new ZodBody(savePlanSchema)) body: SavePlanInput,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<PlanView> {
    return this.plans.save(user.id, body);
  }

  /** Not gated: someone whose subscription lapsed still sees, runs and deletes their plans. */
  @Get()
  list(@CurrentUser() user: AuthenticatedUser): Promise<PlanListItem[]> {
    return this.plans.list(user.id);
  }

  @Get(':id')
  detail(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<PlanView> {
    return this.plans.detail(user.id, id);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.plans.remove(user.id, id);
  }

  @Post('sessions/:sessionId/complete')
  complete(
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
    @Body(new ZodBody(completePlanSessionSchema)) body: CompletePlanSessionInput,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<{ trainingSessionId: string }> {
    return this.plans.completeSession(user.id, sessionId, body);
  }
}
