/*
  Warnings:

  - Added the required column `eventId` to the `Hold` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `Hold` table without a default value. This is not possible if the table is not empty.

*/
-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "HoldStatus" ADD VALUE 'PENDING';
ALTER TYPE "HoldStatus" ADD VALUE 'FAILED';

-- AlterTable
ALTER TABLE "Hold" ADD COLUMN     "eventId" UUID NOT NULL,
ADD COLUMN     "locksReleasedAt" TIMESTAMPTZ(6),
ADD COLUMN     "updatedAt" TIMESTAMPTZ(6) NOT NULL,
ALTER COLUMN "status" SET DEFAULT 'PENDING';

-- CreateIndex
CREATE INDEX "Hold_eventId_status_idx" ON "Hold"("eventId", "status");

-- CreateIndex
CREATE INDEX "Hold_status_createdAt_idx" ON "Hold"("status", "createdAt");

-- AddForeignKey
ALTER TABLE "Hold" ADD CONSTRAINT "Hold_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Custom index
CREATE INDEX "Hold_pending_lock_cleanup_idx"
ON "Hold" ("updatedAt")
WHERE
  "locksReleasedAt" IS NULL
  AND "status" IN ('RELEASED', 'EXPIRED', 'FAILED', 'CONSUMED');
