import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  classQuerySchema,
  createClassSchema,
  markAttendanceSchema,
  type ClassAttendance,
  type ClassQuery,
  type ClassSessionSummary,
  type CreateClassInput,
  type MarkAttendanceInput,
} from '@bjj/shared';
import { AcademyRoleGuard, AcademyRoles } from '../academies/guards/academy-role.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/types';
import { ZodBody, ZodQuery } from '../common/pipes/zod-validation.pipe';
import { AttendanceService } from './attendance.service';

/**
 * Coach-only, and scoped to one academy so AcademyRoleGuard can prove the caller coaches at
 * THIS gym. Athletes deliberately cannot reach any of this: self-marked attendance is not
 * attendance, and the register is a record about people made by someone with authority.
 */
@Controller('academies/:academyId/classes')
@UseGuards(AcademyRoleGuard)
export class AttendanceController {
  constructor(private readonly attendance: AttendanceService) {}

  @AcademyRoles('OWNER', 'COACH')
  @Post()
  createClass(
    @Param('academyId', ParseUUIDPipe) academyId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodBody(createClassSchema)) body: CreateClassInput,
  ) {
    return this.attendance.createClass(academyId, user.id, body);
  }

  @AcademyRoles('OWNER', 'COACH')
  @Get()
  listClasses(
    @Param('academyId', ParseUUIDPipe) academyId: string,
    @Query(new ZodQuery(classQuerySchema)) query: ClassQuery,
  ): Promise<ClassSessionSummary[]> {
    return this.attendance.listClasses(academyId, query);
  }

  @AcademyRoles('OWNER', 'COACH')
  @Get(':classId')
  classAttendance(
    @Param('academyId', ParseUUIDPipe) academyId: string,
    @Param('classId', ParseUUIDPipe) classId: string,
  ): Promise<ClassAttendance> {
    return this.attendance.classAttendance(academyId, classId);
  }

  @AcademyRoles('OWNER', 'COACH')
  @Put(':classId/attendance')
  mark(
    @Param('academyId', ParseUUIDPipe) academyId: string,
    @Param('classId', ParseUUIDPipe) classId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodBody(markAttendanceSchema)) body: MarkAttendanceInput,
  ): Promise<{ marked: number; cleared: number }> {
    return this.attendance.mark(academyId, classId, user.id, body);
  }

  /** For the class a coach created by mistake. Attendance cascades; the audit row remains. */
  @AcademyRoles('OWNER', 'COACH')
  @Delete(':classId')
  @HttpCode(204)
  deleteClass(
    @Param('academyId', ParseUUIDPipe) academyId: string,
    @Param('classId', ParseUUIDPipe) classId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.attendance.deleteClass(academyId, classId, user.id);
  }
}
