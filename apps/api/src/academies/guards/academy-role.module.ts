import { Module } from '@nestjs/common';
import { AcademyRoleGuard } from './academy-role.guard';

/**
 * The per-academy role guard alone, so feature modules can enforce "coaches at THIS gym"
 * without importing all of AcademiesModule. Keeping this separate is what lets AcademiesModule
 * depend on those feature modules (e.g. attendance) instead of forming a cycle.
 */
@Module({ providers: [AcademyRoleGuard], exports: [AcademyRoleGuard] })
export class AcademyRoleModule {}
