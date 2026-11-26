import { Module } from '@nestjs/common';
import { AdminContentService } from './admin-content.service';
import { AdminController } from './admin.controller';
import { AppDataController } from './app-data.controller';
import { AuditService } from './audit.service';
import { DrillsService } from './drills.service';
import { ProgramsAdminService } from './programs-admin.service';
import { TranslationsService } from './translations.service';
import { UsersAdminService } from './users-admin.service';

/** The admin site's API (/v1/admin) and the app data it manages (/v1/drills, /v1/translations). */
@Module({
  controllers: [AdminController, AppDataController],
  providers: [
    AuditService,
    AdminContentService,
    ProgramsAdminService,
    DrillsService,
    TranslationsService,
    UsersAdminService,
  ],
})
export class AdminModule {}
