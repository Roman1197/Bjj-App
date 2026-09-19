import { Module } from '@nestjs/common';
import { AcademyRoleModule } from '../academies/guards/academy-role.module';
import { AttendanceController } from './attendance.controller';
import { AttendanceService } from './attendance.service';

@Module({
  imports: [AcademyRoleModule],
  controllers: [AttendanceController],
  providers: [AttendanceService],
  exports: [AttendanceService],
})
export class AttendanceModule {}
