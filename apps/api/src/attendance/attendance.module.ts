import { Module } from '@nestjs/common';
import { AcademyRoleModule } from '../academies/guards/academy-role.module';
import { AttendanceController } from './attendance.controller';
import { AttendanceService } from './attendance.service';
import { TimetableController } from './timetable.controller';
import { TimetableService } from './timetable.service';

@Module({
  imports: [AcademyRoleModule],
  controllers: [AttendanceController, TimetableController],
  providers: [AttendanceService, TimetableService],
  exports: [AttendanceService],
})
export class AttendanceModule {}
