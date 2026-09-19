import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import {
  createAssignmentSchema,
  updateAssignmentSchema,
  type CreateAssignmentInput,
} from '@bjj/shared';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/types';
import { ZodBody } from '../common/pipes/zod-validation.pipe';
import { AssignmentsService } from './assignments.service';

@Controller('assignments')
export class AssignmentsController {
  constructor(private readonly assignments: AssignmentsService) {}

  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodBody(createAssignmentSchema)) body: CreateAssignmentInput,
  ) {
    return this.assignments.create(user.id, body);
  }

  @Get()
  mine(@CurrentUser() user: AuthenticatedUser) {
    return this.assignments.listForAthlete(user.id);
  }

  @Patch(':assignmentId')
  updateStatus(
    @Param('assignmentId', ParseUUIDPipe) assignmentId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodBody(updateAssignmentSchema)) body: typeof updateAssignmentSchema._output,
  ) {
    return this.assignments.updateStatus(assignmentId, user.id, body.status);
  }
}
