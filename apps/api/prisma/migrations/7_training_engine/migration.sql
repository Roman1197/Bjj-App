-- CreateEnum
CREATE TYPE "DrillCategory" AS ENUM ('WARMUP', 'MOBILITY', 'SOLO_MOVEMENT', 'PARTNER_DRILL', 'SITUATIONAL', 'COOLDOWN');

-- CreateEnum
CREATE TYPE "DrillMode" AS ENUM ('SOLO', 'PARTNER');

-- CreateEnum
CREATE TYPE "PlanKind" AS ENUM ('SESSION', 'CYCLE');

-- CreateEnum
CREATE TYPE "PlanPhase" AS ENUM ('WARMUP', 'TECHNIQUE', 'SITUATIONAL', 'COOLDOWN');

-- CreateTable
CREATE TABLE "TrainingDrill" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" "DrillCategory" NOT NULL,
    "mode" "DrillMode" NOT NULL DEFAULT 'SOLO',
    "ruleset" "Ruleset" NOT NULL DEFAULT 'BOTH',
    "minBelt" "Belt" NOT NULL DEFAULT 'WHITE',
    "intensity" INTEGER NOT NULL DEFAULT 2,
    "summary" TEXT,
    "cues" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "workSeconds" INTEGER NOT NULL,
    "restSeconds" INTEGER NOT NULL DEFAULT 0,
    "rounds" INTEGER NOT NULL DEFAULT 1,
    "perSide" BOOLEAN NOT NULL DEFAULT false,
    "animationSlug" TEXT,
    "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
    "accessTier" "AccessTier" NOT NULL DEFAULT 'FREE',
    "publishedAt" TIMESTAMP(3),
    "earlyAccessFrom" TIMESTAMP(3),
    "earlyAccessTier" "AccessTier" NOT NULL DEFAULT 'ELITE',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TrainingDrill_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DrillLink" (
    "id" TEXT NOT NULL,
    "drillId" TEXT NOT NULL,
    "positionId" TEXT,
    "family" TEXT,

    CONSTRAINT "DrillLink_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrainingPlan" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "kind" "PlanKind" NOT NULL,
    "goal" TEXT NOT NULL,
    "focusPositionId" TEXT,
    "minutes" INTEGER NOT NULL,
    "weeks" INTEGER NOT NULL DEFAULT 1,
    "sessionsPerWeek" INTEGER NOT NULL DEFAULT 1,
    "mode" "DrillMode" NOT NULL,
    "ruleset" "Ruleset" NOT NULL,
    "belt" "Belt" NOT NULL,
    "seed" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TrainingPlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlanSession" (
    "id" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "week" INTEGER NOT NULL DEFAULT 1,
    "day" INTEGER NOT NULL DEFAULT 1,
    "title" TEXT NOT NULL,
    "minutes" INTEGER NOT NULL,
    "completedAt" TIMESTAMP(3),
    "trainingSessionId" TEXT,

    CONSTRAINT "PlanSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlanBlock" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "phase" "PlanPhase" NOT NULL,
    "drillId" TEXT,
    "techniqueId" TEXT,
    "title" TEXT NOT NULL,
    "seconds" INTEGER NOT NULL,
    "rounds" INTEGER NOT NULL DEFAULT 1,
    "reps" INTEGER,
    "note" TEXT,

    CONSTRAINT "PlanBlock_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TrainingDrill_slug_key" ON "TrainingDrill"("slug");

-- CreateIndex
CREATE INDEX "TrainingDrill_status_category_accessTier_idx" ON "TrainingDrill"("status", "category", "accessTier");

-- CreateIndex
CREATE INDEX "DrillLink_drillId_idx" ON "DrillLink"("drillId");

-- CreateIndex
CREATE INDEX "DrillLink_positionId_idx" ON "DrillLink"("positionId");

-- CreateIndex
CREATE INDEX "DrillLink_family_idx" ON "DrillLink"("family");

-- CreateIndex
CREATE INDEX "TrainingPlan_userId_createdAt_idx" ON "TrainingPlan"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "PlanSession_planId_week_day_idx" ON "PlanSession"("planId", "week", "day");

-- CreateIndex
CREATE INDEX "PlanBlock_sessionId_sortOrder_idx" ON "PlanBlock"("sessionId", "sortOrder");

-- AddForeignKey
ALTER TABLE "DrillLink" ADD CONSTRAINT "DrillLink_drillId_fkey" FOREIGN KEY ("drillId") REFERENCES "TrainingDrill"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DrillLink" ADD CONSTRAINT "DrillLink_positionId_fkey" FOREIGN KEY ("positionId") REFERENCES "Position"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingPlan" ADD CONSTRAINT "TrainingPlan_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingPlan" ADD CONSTRAINT "TrainingPlan_focusPositionId_fkey" FOREIGN KEY ("focusPositionId") REFERENCES "Position"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanSession" ADD CONSTRAINT "PlanSession_planId_fkey" FOREIGN KEY ("planId") REFERENCES "TrainingPlan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanBlock" ADD CONSTRAINT "PlanBlock_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "PlanSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanBlock" ADD CONSTRAINT "PlanBlock_drillId_fkey" FOREIGN KEY ("drillId") REFERENCES "TrainingDrill"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlanBlock" ADD CONSTRAINT "PlanBlock_techniqueId_fkey" FOREIGN KEY ("techniqueId") REFERENCES "Technique"("id") ON DELETE SET NULL ON UPDATE CASCADE;
