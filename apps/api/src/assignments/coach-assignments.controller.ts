import { Controller, Get, Param, ParseUUIDPipe, Query, UseGuards } from '@nestjs/common';
import { coachAssignmentQuerySchema, type CoachAssignment, type CoachAssignmentQuery } from '@bjj/shared';
import { AcademyRoleGuard, AcademyRoles } from '../academies/guards/academy-role.guard';
import { ZodQuery } from '../common/pipes/zod-validation.pipe';
import { AssignmentsService } from './assignments.service';

/**
 * Coach-facing view of assignments, mounted under the academy so AcademyRoleGuard can read
 * `:academyId` from the path and prove the caller coaches at THIS gym.
 */
@Controller('academies/:academyId/assignments')
@UseGuards(AcademyRoleGuard)
export class CoachAssignmentsController {
  constructor(private readonly assignments: AssignmentsService) {}

  @AcademyRoles('OWNER', 'COACH')
  @Get()
  list(
    @Param('academyId', ParseUUIDPipe) academyId: string,
    @Query(new ZodQuery(coachAssignmentQuerySchema)) query: CoachAssignmentQuery,
  ): Promise<CoachAssignment[]> {
    return this.assignments.listForAcademy(academyId, query);
  }
}
