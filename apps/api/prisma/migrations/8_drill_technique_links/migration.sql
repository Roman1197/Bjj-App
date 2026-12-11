-- AlterTable
ALTER TABLE "DrillLink" ADD COLUMN     "techniqueId" TEXT;

-- CreateIndex
CREATE INDEX "DrillLink_techniqueId_idx" ON "DrillLink"("techniqueId");

-- AddForeignKey
ALTER TABLE "DrillLink" ADD CONSTRAINT "DrillLink_techniqueId_fkey" FOREIGN KEY ("techniqueId") REFERENCES "Technique"("id") ON DELETE CASCADE ON UPDATE CASCADE;
