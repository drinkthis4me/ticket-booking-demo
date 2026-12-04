import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { seedAdminAccount } from "./admin-account";
import { seedE2eAccounts } from "./e2e-accounts";
import { createSeedPlan } from "./seed-data";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is required to seed the database");
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main() {
  await seedAdminAccount(prisma);

  await seedE2eAccounts(prisma);

  const plan = createSeedPlan();

  await prisma.$transaction(
    async (tx) => {
      // Booking rows are included so re-seeding cannot leave orphaned seats.
      await tx.$executeRaw`TRUNCATE TABLE
        "Payment", "BookingSeat", "Booking", "HoldSeat", "Hold",
        "EventSeat", "EventPriceTier", "EventPlacement", "Event", "Seat", "Section", "VenueMapElement", "Venue", "Category"
        RESTART IDENTITY CASCADE;`;

      await tx.category.createMany({ data: plan.categories });
      await tx.venue.createMany({ data: plan.venues });
      await tx.venueMapElement.createMany({ data: plan.mapElements });
      await tx.section.createMany({ data: plan.sections });
      await tx.seat.createMany({ data: plan.seats });
      await tx.event.createMany({ data: plan.events });
      await tx.eventPlacement.createMany({ data: plan.placements });
      await tx.eventPriceTier.createMany({ data: plan.eventPriceTiers });

      const eventSeatChunkSize = 10_000;
      for (let i = 0; i < plan.eventSeats.length; i += eventSeatChunkSize) {
        await tx.eventSeat.createMany({
          data: plan.eventSeats.slice(i, i + eventSeatChunkSize),
        });
      }
    },
    { maxWait: 10_000, timeout: 300_000 },
  );

  console.log(
    [
      "Seed completed successfully.",
      `${plan.categories.length} categories`,
      `${plan.venues.length} venues`,
      `${plan.mapElements.length} map elements`,
      `${plan.sections.length} sections`,
      `${plan.seats.length} seats`,
      `${plan.events.length} events`,
      `${plan.placements.length} placements`,
      `${plan.eventPriceTiers.length} event price tiers`,
      `${plan.eventSeats.length} event seats`,
    ].join("\n"),
  );
}

main()
  .catch((error) => {
    console.error("Error seeding database:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
