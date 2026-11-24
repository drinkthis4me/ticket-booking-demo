import "dotenv/config";
import { PasswordHasher } from "@nestjs/authentication";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { createSeedPlan } from "./seed-data";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is required to seed the database");
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });
const passwordHasher = new PasswordHasher();

async function main() {
  const passwordHash = await passwordHasher.hash("password");

  const admin = await prisma.user.upsert({
    where: { email: "admin@test.org" },
    update: {
      role: ["customer", "admin"],
      passwordHash,
    },
    create: {
      email: "admin@test.org",
      emailVerified: true,
      passwordHash,
      role: ["customer", "admin"],
      name: "Admin",
    },
  });

  console.log(`Seeded admin user: ${admin.email} (id: ${admin.id})`);

  const plan = createSeedPlan();

  await prisma.$transaction(
    async (tx) => {
      // Booking rows are included so re-seeding cannot leave orphaned seats.
      await tx.$executeRaw`TRUNCATE TABLE
        "Payment", "BookingSeat", "Booking", "HoldSeat", "Hold",
        "EventSeat", "EventPlacement", "Event", "Seat", "Section", "Venue", "Category"
        RESTART IDENTITY CASCADE;`;

      await tx.category.createMany({ data: plan.categories });
      await tx.venue.createMany({ data: plan.venues });
      await tx.section.createMany({ data: plan.sections });
      await tx.seat.createMany({ data: plan.seats });
      await tx.event.createMany({ data: plan.events });
      await tx.eventPlacement.createMany({ data: plan.placements });
      await tx.eventSeat.createMany({ data: plan.eventSeats });
    },
    { maxWait: 10_000, timeout: 120_000 },
  );

  console.log(
    [
      "Seed completed successfully.",
      `${plan.categories.length} categories`,
      `${plan.venues.length} venues`,
      `${plan.sections.length} sections`,
      `${plan.seats.length} seats`,
      `${plan.events.length} events`,
      `${plan.placements.length} placements`,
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
