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
  academySettingsSchema,
  openTimetableClassSchema,
  timetableDayQuerySchema,
  timetableSlotInputSchema,
  type AcademySettingsInput,
  type OpenTimetableClassInput,
  type Timetable,
  type TimetableDay,
  type TimetableDayQuery,
  type TimetableSlot,
  type TimetableSlotInput,
} from '@bjj/shared';
import { AcademyRoleGuard, AcademyRoles } from '../academies/guards/academy-role.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/types';
import { ZodBody, ZodQuery } from '../common/pipes/zod-validation.pipe';
import { TimetableService } from './timetable.service';

/**
 * The academy's weekly timetable. Coach-only, like the register it feeds: AcademyRoleGuard
 * proves the caller coaches at THIS academy on every request.
 */
@Controller('academies/:academyId/timetable')
@UseGuards(AcademyRoleGuard)
export class TimetableController {
  constructor(private readonly timetable: TimetableService) {}

  @AcademyRoles('OWNER', 'COACH')
  @Get()
  list(@Param('academyId', ParseUUIDPipe) academyId: string): Promise<Timetable> {
    return this.timetable.list(academyId);
  }

  /** The zone every slot's time is read in. Must be set before the first slot. */
  @AcademyRoles('OWNER', 'COACH')
  @Put('timezone')
  setTimezone(
    @Param('academyId', ParseUUIDPipe) academyId: string,
    @Body(new ZodBody(academySettingsSchema)) body: AcademySettingsInput,
  ): Promise<{ timezone: string }> {
    return this.timetable.setTimezone(academyId, body);
  }

  @AcademyRoles('OWNER', 'COACH')
  @Post()
  addSlot(
    @Param('academyId', ParseUUIDPipe) academyId: string,
    @Body(new ZodBody(timetableSlotInputSchema)) body: TimetableSlotInput,
  ): Promise<TimetableSlot> {
    return this.timetable.addSlot(academyId, body);
  }

  /** Today's classes by default, each with the register opened from it, if any. */
  @AcademyRoles('OWNER', 'COACH')
  @Get('day')
  day(
    @Param('academyId', ParseUUIDPipe) academyId: string,
    @Query(new ZodQuery(timetableDayQuerySchema)) query: TimetableDayQuery,
  ): Promise<TimetableDay> {
    return this.timetable.day(academyId, query.date);
  }

  /** Find or create the class for this slot on a day, and return it for the register. */
  @AcademyRoles('OWNER', 'COACH')
  @Post(':slotId/open')
  @HttpCode(200)
  open(
    @Param('academyId', ParseUUIDPipe) academyId: string,
    @Param('slotId', ParseUUIDPipe) slotId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodBody(openTimetableClassSchema)) body: OpenTimetableClassInput,
  ): Promise<{ id: string; created: boolean }> {
    return this.timetable.open(academyId, slotId, user.id, body);
  }

  @AcademyRoles('OWNER', 'COACH')
  @Delete(':slotId')
  @HttpCode(204)
  removeSlot(
    @Param('academyId', ParseUUIDPipe) academyId: string,
    @Param('slotId', ParseUUIDPipe) slotId: string,
  ): Promise<void> {
    return this.timetable.removeSlot(academyId, slotId);
  }
}
