import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  rosterQuerySchema,
  type AcademyDetail,
  type AdminAcademy,
  type AssignableAthlete,
  type AthleteDetail,
  type RosterEntry,
  type RosterQuery,
} from '@bjj/shared';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { RolesGuard } from '../auth/guards/roles.guard';
import type { AuthenticatedUser } from '../auth/types';
import { ZodBody, ZodQuery } from '../common/pipes/zod-validation.pipe';
import {
  AcademiesService,
  changeRoleSchema,
  createAcademySchema,
  joinAcademySchema,
} from './academies.service';
import { AcademyRoleGuard, AcademyRoles } from './guards/academy-role.guard';

@Controller('academies')
@UseGuards(AcademyRoleGuard)
export class AcademiesController {
  constructor(private readonly academies: AcademiesService) {}

  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodBody(createAcademySchema)) body: typeof createAcademySchema._output,
  ) {
    return this.academies.create(user.id, body);
  }

  /** Admins only: every academy, so they can open any gym's coach tools. */
  @Get()
  @Roles('ADMIN')
  @UseGuards(RolesGuard)
  listAll(): Promise<AdminAcademy[]> {
    return this.academies.listAll();
  }

  @Post('join')
  @HttpCode(200)
  join(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodBody(joinAcademySchema)) body: typeof joinAcademySchema._output,
  ) {
    return this.academies.joinByInviteCode(user.id, body.inviteCode);
  }

  /** Coach-only: the response carries the invite code, which is effectively a join credential. */
  @AcademyRoles('OWNER', 'COACH')
  @Get(':academyId')
  detail(
    @Param('academyId', ParseUUIDPipe) academyId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<AcademyDetail> {
    return this.academies.detail(academyId, user);
  }

  @AcademyRoles('OWNER', 'COACH')
  @Get(':academyId/roster')
  roster(
    @Param('academyId', ParseUUIDPipe) academyId: string,
    @Query(new ZodQuery(rosterQuerySchema)) query: RosterQuery,
  ): Promise<RosterEntry[]> {
    return this.academies.roster(academyId, query);
  }

  @AcademyRoles('OWNER', 'COACH')
  @Get(':academyId/athletes')
  assignableAthletes(
    @Param('academyId', ParseUUIDPipe) academyId: string,
  ): Promise<AssignableAthlete[]> {
    return this.academies.assignableAthletes(academyId);
  }

  @AcademyRoles('OWNER', 'COACH')
  @Get(':academyId/athletes/:athleteId')
  athleteDetail(
    @Param('academyId', ParseUUIDPipe) academyId: string,
    @Param('athleteId', ParseUUIDPipe) athleteId: string,
  ): Promise<AthleteDetail> {
    return this.academies.athleteDetail(academyId, athleteId);
  }

  @AcademyRoles('OWNER')
  @Patch(':academyId/members')
  @HttpCode(204)
  changeRole(
    @Param('academyId', ParseUUIDPipe) academyId: string,
    @Body(new ZodBody(changeRoleSchema)) body: typeof changeRoleSchema._output,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.academies.changeRole(academyId, body, user.id);
  }
}
