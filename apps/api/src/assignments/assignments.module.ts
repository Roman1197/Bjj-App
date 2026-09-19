import { Module } from '@nestjs/common';
import { AcademiesModule } from '../academies/academies.module';
import { AssignmentsController } from './assignments.controller';
import { AssignmentsService } from './assignments.service';
import { CoachAssignmentsController } from './coach-assignments.controller';

@Module({
  // For AcademyRoleGuard — coach routes are scoped to one academy.
  imports: [AcademiesModule],
  controllers: [AssignmentsController, CoachAssignmentsController],
  providers: [AssignmentsService],
})
export class AssignmentsModule {}
