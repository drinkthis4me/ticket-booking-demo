/*
  Warnings:

  - A unique constraint covering the columns `[slug]` on the table `Event` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `categoryId` to the `Event` table without a default value. This is not possible if the table is not empty.
  - Added the required column `slug` to the `Event` table without a default value. This is not possible if the table is not empty.
  - Added the required column `timeZone` to the `Event` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `Event` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "EventPlacementType" AS ENUM ('HOME_FEATURED', 'HOME_EVENTS');

-- AlterTable
ALTER TABLE "Event" ADD COLUMN     "categoryId" UUID NOT NULL,
ADD COLUMN     "coverImageAlt" VARCHAR(255),
ADD COLUMN     "coverImageUrl" VARCHAR(2048),
ADD COLUMN     "publishedAt" TIMESTAMPTZ(6),
ADD COLUMN     "salesEndsAt" TIMESTAMPTZ(6),
ADD COLUMN     "salesStartsAt" TIMESTAMPTZ(6),
ADD COLUMN     "slug" VARCHAR(150) NOT NULL,
ADD COLUMN     "subtitle" VARCHAR(255),
ADD COLUMN     "timeZone" VARCHAR(50) NOT NULL,
ADD COLUMN     "updatedAt" TIMESTAMPTZ(6) NOT NULL;

-- CreateTable
CREATE TABLE "Category" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(50) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "Category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventPlacement" (
    "id" UUID NOT NULL,
    "type" "EventPlacementType" NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "startsAt" TIMESTAMPTZ(6),
    "endsAt" TIMESTAMPTZ(6),
    "eventId" UUID NOT NULL,

    CONSTRAINT "EventPlacement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Category_slug_key" ON "Category"("slug");

-- CreateIndex
CREATE INDEX "EventPlacement_type_sortOrder_idx" ON "EventPlacement"("type", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "EventPlacement_eventId_type_key" ON "EventPlacement"("eventId", "type");

-- CreateIndex
CREATE UNIQUE INDEX "Event_slug_key" ON "Event"("slug");

-- CreateIndex
CREATE INDEX "Event_categoryId_startsAt_idx" ON "Event"("categoryId", "startsAt");

-- CreateIndex
CREATE INDEX "Event_publishedAt_idx" ON "Event"("publishedAt");

-- AddForeignKey
ALTER TABLE "Event" ADD CONSTRAINT "Event_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventPlacement" ADD CONSTRAINT "EventPlacement_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
