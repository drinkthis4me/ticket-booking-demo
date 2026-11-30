/*
  Warnings:

  - A unique constraint covering the columns `[slug]` on the table `Venue` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `slug` to the `Venue` table without a default value. This is not possible if the table is not empty.

*/
-- AlterEnum
ALTER TYPE "EventStatus" ADD VALUE 'POSTPONED';

-- AlterTable
ALTER TABLE "Event" ADD COLUMN     "doorsAt" TIMESTAMPTZ(6),
ADD COLUMN     "minimumAge" INTEGER,
ADD COLUMN     "statusNotice" TEXT;

-- AlterTable
ALTER TABLE "Venue" ADD COLUMN     "accessibilityContact" VARCHAR(255),
ADD COLUMN     "capacity" INTEGER,
ADD COLUMN     "mapUrl" VARCHAR(2048),
ADD COLUMN     "postalCode" VARCHAR(20),
ADD COLUMN     "region" VARCHAR(100),
ADD COLUMN     "slug" VARCHAR(150) NOT NULL,
ADD COLUMN     "transitNote" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Venue_slug_key" ON "Venue"("slug");
