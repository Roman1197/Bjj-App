import { Module } from '@nestjs/common';
import { AcademiesController } from './academies.controller';
import { AcademiesService } from './academies.service';
import { AcademyRoleGuard } from './guards/academy-role.guard';

@Module({
  controllers: [AcademiesController],
  providers: [AcademiesService, AcademyRoleGuard],
  exports: [AcademiesService, AcademyRoleGuard],
})
export class AcademiesModule {}
