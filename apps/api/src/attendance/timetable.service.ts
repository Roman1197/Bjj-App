import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  countsAsAttended,
  type AcademySettingsInput,
  type OpenTimetableClassInput,
  type Timetable,
  type TimetableDay,
  type TimetableSlot,
  type TimetableSlotInput,
} from '@bjj/shared';
import { PrismaService } from '../common/prisma/prisma.service';
import { defaultClassTitle } from './attendance-math';
import {
  dayBounds,
  isValidTimeZone,
  localDateIn,
  weekdayOf,
  zonedTimeToUtc,
  type LocalDate,
} from './timetable-math';

const SLOT_SELECT = {
  id: true,
  title: true,
  weekday: true,
  startMinute: true,
  durationMinutes: true,
  ruleset: true,
} as const;

/** More than a gym runs in a week; a cap so a stuck client cannot fill the table. */
const MAX_SLOTS = 100;

/**
 * The academy's weekly timetable, and the bridge from a slot to a real class.
 *
 * Slots never become classes on their own. A coach opens one — "take the register for tonight's
 * 18:00" — and only then does a ClassSession exist, so attendance rates count the classes that
 * happened, not every class the timetable promised.
 */
@Injectable()
export class TimetableService {
  constructor(private readonly prisma: PrismaService) {}

  async setTimezone(academyId: string, input: AcademySettingsInput): Promise<{ timezone: string }> {
    if (!isValidTimeZone(input.timezone)) {
      throw new BadRequestException(`Unknown time zone: ${input.timezone}`);
    }
    // Existing slots keep their wall-clock times: "18:00" means 18:00 in the new zone.
    await this.prisma.academy.update({
      where: { id: academyId },
      data: { timezone: input.timezone },
    });
    return { timezone: input.timezone };
  }

  async list(academyId: string): Promise<Timetable> {
    const [academy, slots] = await Promise.all([
      this.academy(academyId),
      this.prisma.classSchedule.findMany({
        where: { academyId },
        orderBy: [{ weekday: 'asc' }, { startMinute: 'asc' }],
        select: SLOT_SELECT,
      }),
    ]);
    return { timezone: academy.timezone, slots };
  }

  async addSlot(academyId: string, input: TimetableSlotInput): Promise<TimetableSlot> {
    const academy = await this.academy(academyId);
    if (!academy.timezone) {
      throw new ConflictException('Set the academy’s time zone before building its timetable');
    }
    const count = await this.prisma.classSchedule.count({ where: { academyId } });
    if (count >= MAX_SLOTS) throw new BadRequestException('The timetable is full');

    return this.prisma.classSchedule.create({
      data: {
        academyId,
        title: input.title ?? defaultClassTitle(Math.floor(input.startMinute / 60), input.ruleset),
        weekday: input.weekday,
        startMinute: input.startMinute,
        durationMinutes: input.durationMinutes,
        ruleset: input.ruleset,
      },
      select: SLOT_SELECT,
    });
  }

  /** Classes already opened from the slot stay, with their registers; they just lose the link. */
  async removeSlot(academyId: string, slotId: string): Promise<void> {
    const { count } = await this.prisma.classSchedule.deleteMany({
      where: { id: slotId, academyId },
    });
    if (count === 0) throw new NotFoundException('Timetable slot not found');
  }

  /** One day of the timetable, each slot paired with the class opened from it, if any. */
  async day(academyId: string, date?: LocalDate): Promise<TimetableDay> {
    const timezone = await this.zoneOf(academyId);
    const day = date ?? localDateIn(timezone);
    const { start, end } = dayBounds(day, timezone);

    const [slots, opened] = await Promise.all([
      this.prisma.classSchedule.findMany({
        where: { academyId, weekday: weekdayOf(day) },
        orderBy: { startMinute: 'asc' },
        select: SLOT_SELECT,
      }),
      this.prisma.classSession.findMany({
        where: { academyId, scheduleId: { not: null }, startsAt: { gte: start, lt: end } },
        select: { id: true, scheduleId: true, attendance: { select: { status: true } } },
      }),
    ]);

    // Matched by slot and day rather than exact start time, so moving a slot's time after its
    // register was opened today does not offer to open a second class.
    const openedBySlot = new Map(opened.map((c) => [c.scheduleId, c]));

    return {
      date: day,
      timezone,
      classes: slots.map((slot) => {
        const session = openedBySlot.get(slot.id);
        return {
          slot,
          startsAt: zonedTimeToUtc(day, slot.startMinute, timezone).toISOString(),
          classId: session?.id ?? null,
          attended: session?.attendance.filter((a) => countsAsAttended(a.status)).length ?? 0,
        };
      }),
    };
  }

  /**
   * Find or create the class for a slot on a day — the register's "open". Idempotent: a second
   * tap, or a second coach, gets the same class.
   */
  async open(
    academyId: string,
    slotId: string,
    coachId: string,
    input: OpenTimetableClassInput,
  ): Promise<{ id: string; created: boolean }> {
    const timezone = await this.zoneOf(academyId);
    const today = localDateIn(timezone);
    const day = input.date ?? today;
    // Plain string comparison is date order for YYYY-MM-DD.
    if (day > today) {
      throw new BadRequestException('That class has not happened yet');
    }

    const slot = await this.prisma.classSchedule.findFirst({
      where: { id: slotId, academyId },
      select: SLOT_SELECT,
    });
    if (!slot) throw new NotFoundException('Timetable slot not found');
    if (weekdayOf(day) !== slot.weekday) {
      throw new BadRequestException('That slot is not on the timetable for that day');
    }

    const existing = await this.openedOn(slot.id, day, timezone);
    if (existing) return { id: existing, created: false };

    try {
      const created = await this.prisma.classSession.create({
        data: {
          academyId,
          scheduleId: slot.id,
          coachId,
          // Copied, not referenced: editing the timetable later must not rewrite history.
          title: slot.title,
          startsAt: zonedTimeToUtc(day, slot.startMinute, timezone),
          durationMinutes: slot.durationMinutes,
          ruleset: slot.ruleset,
        },
        select: { id: true },
      });
      return { id: created.id, created: true };
    } catch (e) {
      // Two coaches tapped at once and the other insert won the unique (scheduleId, startsAt).
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') {
        const winner = await this.openedOn(slot.id, day, timezone);
        if (winner) return { id: winner, created: false };
      }
      throw e;
    }
  }

  private async openedOn(slotId: string, day: LocalDate, timezone: string) {
    const { start, end } = dayBounds(day, timezone);
    const session = await this.prisma.classSession.findFirst({
      where: { scheduleId: slotId, startsAt: { gte: start, lt: end } },
      select: { id: true },
    });
    return session?.id ?? null;
  }

  private async academy(academyId: string) {
    const academy = await this.prisma.academy.findUnique({
      where: { id: academyId },
      select: { timezone: true },
    });
    if (!academy) throw new NotFoundException('Academy not found');
    return academy;
  }

  private async zoneOf(academyId: string): Promise<string> {
    const { timezone } = await this.academy(academyId);
    if (!timezone) throw new ConflictException('This academy has no time zone set yet');
    return timezone;
  }
}
