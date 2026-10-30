-- A recurring weekly timetable. Slots are templates; a ClassSession is created from one only
-- when a coach opens that day's register.
ALTER TABLE "Academy" ADD COLUMN "timezone" TEXT;

CREATE TABLE "ClassSchedule" (
    "id" TEXT NOT NULL,
    "academyId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "weekday" INTEGER NOT NULL,
    "startMinute" INTEGER NOT NULL,
    "durationMinutes" INTEGER NOT NULL DEFAULT 60,
    "ruleset" "Ruleset" NOT NULL DEFAULT 'GI',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClassSchedule_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "ClassSchedule_weekday_check" CHECK ("weekday" BETWEEN 1 AND 7),
    CONSTRAINT "ClassSchedule_startMinute_check" CHECK ("startMinute" BETWEEN 0 AND 1439)
);

CREATE INDEX "ClassSchedule_academyId_weekday_idx" ON "ClassSchedule"("academyId", "weekday");

ALTER TABLE "ClassSchedule" ADD CONSTRAINT "ClassSchedule_academyId_fkey"
    FOREIGN KEY ("academyId") REFERENCES "Academy"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ClassSession" ADD COLUMN "scheduleId" TEXT;

CREATE UNIQUE INDEX "ClassSession_scheduleId_startsAt_key" ON "ClassSession"("scheduleId", "startsAt");

ALTER TABLE "ClassSession" ADD CONSTRAINT "ClassSession_scheduleId_fkey"
    FOREIGN KEY ("scheduleId") REFERENCES "ClassSchedule"("id") ON DELETE SET NULL ON UPDATE CASCADE;
