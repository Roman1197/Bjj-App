import { Module } from '@nestjs/common';
import { AttendanceModule } from '../attendance/attendance.module';
import { AcademiesController } from './academies.controller';
import { AcademiesService } from './academies.service';
import { AcademyRoleModule } from './guards/academy-role.module';

@Module({
  // AttendanceModule: an athlete's coach-facing profile shows their attendance, and one
  // request is better than two on gym wifi.
  imports: [AcademyRoleModule, AttendanceModule],
  controllers: [AcademiesController],
  providers: [AcademiesService],
  exports: [AcademiesService],
})
export class AcademiesModule {}
