/*
  Warnings:

  - You are about to drop the column `priceMinor` on the `EventSeat` table. All the data in the column will be lost.
  - Added the required column `priceTierId` to the `EventSeat` table without a default value. This is not possible if the table is not empty.
  - Changed the type of `seatNumber` on the `Seat` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Added the required column `updatedAt` to the `Venue` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "VenueMapElementType" AS ENUM ('STAGE', 'PITCH', 'COURT', 'AISLE', 'ENTRANCE', 'OTHER');

-- DropIndex
DROP INDEX "EventSeat_eventId_status_priceMinor_idx";

-- AlterTable
ALTER TABLE "EventSeat" DROP COLUMN "priceMinor",
ADD COLUMN     "priceTierId" UUID NOT NULL;

-- AlterTable
ALTER TABLE "Seat" DROP COLUMN "seatNumber",
ADD COLUMN     "seatNumber" INTEGER NOT NULL;

-- AlterTable
ALTER TABLE "Section" ADD COLUMN     "labelX" DOUBLE PRECISION,
ADD COLUMN     "labelY" DOUBLE PRECISION,
ADD COLUMN     "mapPath" TEXT;

-- AlterTable
ALTER TABLE "Venue" ADD COLUMN     "mapHeight" INTEGER,
ADD COLUMN     "mapWidth" INTEGER,
ADD COLUMN     "updatedAt" TIMESTAMPTZ(6) NOT NULL;

-- CreateTable
CREATE TABLE "VenueMapElement" (
    "id" UUID NOT NULL,
    "venueId" UUID NOT NULL,
    "type" "VenueMapElementType" NOT NULL,
    "name" VARCHAR(100),
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "mapPath" TEXT,
    "x" DOUBLE PRECISION,
    "y" DOUBLE PRECISION,
    "width" DOUBLE PRECISION,
    "height" DOUBLE PRECISION,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "VenueMapElement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventPriceTier" (
    "id" UUID NOT NULL,
    "eventId" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" VARCHAR(255),
    "priceMinor" INTEGER NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "EventPriceTier_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "VenueMapElement_venueId_sortOrder_idx" ON "VenueMapElement"("venueId", "sortOrder");

-- CreateIndex
CREATE INDEX "EventPriceTier_eventId_sortOrder_idx" ON "EventPriceTier"("eventId", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "EventPriceTier_eventId_name_key" ON "EventPriceTier"("eventId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "EventPriceTier_eventId_id_key" ON "EventPriceTier"("eventId", "id");

-- CreateIndex
CREATE INDEX "EventSeat_eventId_status_idx" ON "EventSeat"("eventId", "status");

-- CreateIndex
CREATE INDEX "EventSeat_priceTierId_idx" ON "EventSeat"("priceTierId");

-- CreateIndex
CREATE UNIQUE INDEX "Seat_sectionId_rowLabel_seatNumber_key" ON "Seat"("sectionId", "rowLabel", "seatNumber");

-- AddForeignKey
ALTER TABLE "VenueMapElement" ADD CONSTRAINT "VenueMapElement_venueId_fkey" FOREIGN KEY ("venueId") REFERENCES "Venue"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventSeat" ADD CONSTRAINT "EventSeat_priceTierId_fkey" FOREIGN KEY ("priceTierId") REFERENCES "EventPriceTier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventPriceTier" ADD CONSTRAINT "EventPriceTier_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "Event"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
