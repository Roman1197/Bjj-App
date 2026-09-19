import { Module } from '@nestjs/common';
import { AcademyRoleModule } from '../academies/guards/academy-role.module';
import { AssignmentsController } from './assignments.controller';
import { AssignmentsService } from './assignments.service';
import { CoachAssignmentsController } from './coach-assignments.controller';

@Module({
  // Only the guard is needed — coach routes are scoped to one academy.
  imports: [AcademyRoleModule],
  controllers: [AssignmentsController, CoachAssignmentsController],
  providers: [AssignmentsService],
})
export class AssignmentsModule {}
