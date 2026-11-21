import "dotenv/config";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { PasswordHasher } from "@nestjs/authentication";

const connectionString = process.env.DATABASE_URL;

const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

const passwordHasher = new PasswordHasher();

async function main() {
  const adminEmail = "admin@test.org";
  const adminPassword = "password";
  const passwordHash = await passwordHasher.hash(adminPassword);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      role: ["customer", "admin"],
      passwordHash,
    },
    create: {
      email: adminEmail,
      emailVerified: true,
      passwordHash,
      role: ["customer", "admin"],
      name: "Admin",
    },
  });

  console.log(`Seeded admin user: ${admin.email} (id: ${admin.id})`);

  console.log("Starting raw SQL database seed...");

  await prisma.$transaction(async (tx) => {
    // Optional: Clean up existing seed data if re-running
    await tx.$executeRaw`TRUNCATE TABLE "EventSeat", "Event", "Seat", "Section", "Venue" CASCADE;`;

    const rowsAffected = await tx.$executeRaw`
      WITH
      -- 1. Create 1 Venue
      new_venue AS (
        INSERT INTO "Venue" ("id", "name", "address", "city", "createdAt")
        VALUES (
          gen_random_uuid(),
          'Taipei Arena',
          'No. 2, Section 4, Nanjing E Rd, Songshan District',
          'Taipei',
          NOW()
        )
        RETURNING "id"
      ),

      -- 2. Create 3 Sections (VIP, Main Floor, Balcony)
      new_sections AS (
        INSERT INTO "Section" ("id", "venueId", "name", "description", "sortOrder")
        SELECT
          gen_random_uuid(),
          v."id",
          s.name,
          s.description,
          s.sort_order
        FROM new_venue v
        CROSS JOIN (
          VALUES
            ('VIP Front', 'Front stage VIP area', 1),
            ('Main Floor', 'Standard ground seating', 2),
            ('Upper Balcony', 'Elevated panoramic view', 3)
        ) AS s(name, description, sort_order)
        RETURNING "id", "name", "sortOrder"
      ),

      -- 3. Generate 100 Physical Seats distributed across the 3 sections
      -- (Seats 1-20 -> VIP, 21-60 -> Main Floor, 61-100 -> Balcony)
      seat_series AS (
        SELECT
          gs AS seat_idx,
          CASE
            WHEN gs <= 20 THEN 1
            WHEN gs <= 60 THEN 2
            ELSE 3
          END AS target_sort_order
        FROM generate_series(1, 100) AS gs
      ),
      new_seats AS (
        INSERT INTO "Seat" (
          "id",
          "sectionId",
          "rowLabel",
          "seatNumber",
          "seatType",
          "positionX",
          "positionY"
        )
        SELECT
          gen_random_uuid(),
          sec."id",
          -- Group into rows of 10 (Row A, Row B, etc.)
          'Row ' || CHR(65 + ((ss.seat_idx - 1) / 10)),
          -- Seat numbers 1 to 10 per row
          (((ss.seat_idx - 1) % 10) + 1)::text,
          -- Assign SeatType enum (cast explicitly to Postgres enum type)
          (CASE
            WHEN ss.target_sort_order = 1 THEN 'VIP'
            WHEN ss.seat_idx IN (21, 30) THEN 'ACCESSIBLE'
            ELSE 'STANDARD'
          END)::"SeatType",
          -- Grid coordinates for visual seat map rendering
          (((ss.seat_idx - 1) % 10) * 40.0)::float8,
          (((ss.seat_idx - 1) / 10) * 40.0)::float8
        FROM seat_series ss
        JOIN new_sections sec ON sec."sortOrder" = ss.target_sort_order
        RETURNING "id", "seatType"
      ),

      -- 4. Create 1 Published Event
      new_event AS (
        INSERT INTO "Event" (
          "id",
          "venueId",
          "name",
          "description",
          "startsAt",
          "endsAt",
          "currencyCode",
          "status",
          "createdAt"
        )
        SELECT
          gen_random_uuid(),
          v."id",
          'World Tour Live in Taipei',
          'Opening night concert performance.',
          NOW() + INTERVAL '30 days',
          NOW() + INTERVAL '30 days 3 hours',
          'TWD',
          'PUBLISHED'::"EventStatus",
          NOW()
        FROM new_venue v
        RETURNING "id"
      )

      -- 5. Create 100 EventSeat Inventory Records with tier-based pricing
      INSERT INTO "EventSeat" (
        "id",
        "eventId",
        "seatId",
        "priceMinor",
        "status"
      )
      SELECT
        gen_random_uuid(),
        e."id",
        s."id",
        CASE
          WHEN s."seatType" = 'VIP'::"SeatType" THEN 5800
          WHEN s."seatType" = 'ACCESSIBLE'::"SeatType" THEN 1800
          ELSE 2800
        END,
        'AVAILABLE'::"EventSeatStatus"
      FROM new_seats s
      CROSS JOIN new_event e;
    `;

    console.log(`Seed completed successfully. Created ${rowsAffected} EventSeat records.`);
  });
}

main()
  .catch((e) => {
    console.error("Error seeding database:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
