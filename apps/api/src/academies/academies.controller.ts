import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/types';
import { ZodBody } from '../common/pipes/zod-validation.pipe';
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

  @Post('join')
  @HttpCode(200)
  join(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodBody(joinAcademySchema)) body: typeof joinAcademySchema._output,
  ) {
    return this.academies.joinByInviteCode(user.id, body.inviteCode);
  }

  @AcademyRoles('OWNER', 'COACH')
  @Get(':academyId/roster')
  roster(@Param('academyId', ParseUUIDPipe) academyId: string) {
    return this.academies.roster(academyId);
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
