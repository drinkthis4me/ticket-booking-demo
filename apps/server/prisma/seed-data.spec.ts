import {
  EventPlacementType,
  EventSeatStatus,
  EventStatus,
  SeatType,
} from "@/generated/prisma/enums";
import { describe, expect, it } from "vitest";
import { createSeedPlan, type SeedPlan } from "./seed-data";

const NOW = new Date("2026-06-15T12:00:00.000Z");
const DAY_MS = 24 * 60 * 60 * 1000;
const GENERATED_EVENT_COUNT = 86;
const GENERATED_CURRENCIES = ["TWD", "USD", "JPY", "HKD", "SGD", "EUR"];
const GENERATED_TIME_ZONES = [
  "Asia/Taipei",
  "Asia/Tokyo",
  "Asia/Hong_Kong",
  "Asia/Singapore",
  "America/Los_Angeles",
  "Europe/London",
];
const CURATED_SLUGS = new Set([
  "mira-sol-night-bloom-tour",
  "indigo-hours",
  "the-lantern-room-winter-program",
  "northbound-comedy-night",
  "capital-derby",
  "sable-arcade",
  "lantern-festival-nights",
  "meridian-symphony-rachmaninoff",
  "paper-lanterns-a-new-play",
  "riverside-comedy-marathon",
  "taipei-marathon-expo",
  "harvest-music-festival",
  "comedy-in-the-park",
  "the-last-encore",
  "cuvillies-chamber-recital",
]);

/** Generated slugs end in a two-digit sequence; curated slugs never do. */
function generatedEvents(plan: SeedPlan): SeedPlan["events"] {
  return plan.events.filter((event) => /-\d{2}$/.test(event.slug));
}

/** Stable ids keep assertions focused on the data instead of random UUIDs. */
function makePlan(): SeedPlan {
  let next = 0;
  return createSeedPlan(NOW, () => `seed-${++next}`);
}

type Placement = SeedPlan["placements"][number];

function isActive(placement: Placement): boolean {
  return (
    (placement.startsAt === null || placement.startsAt <= NOW) &&
    (placement.endsAt === null || placement.endsAt > NOW)
  );
}

function eventSlug(plan: SeedPlan, eventId: string): string | undefined {
  return plan.events.find((event) => event.id === eventId)?.slug;
}

describe("createSeedPlan", () => {
  it("builds five categories sorted by sortOrder", () => {
    const { categories } = makePlan();

    expect(categories.map((category) => category.slug)).toEqual([
      "concerts",
      "comedy",
      "theater",
      "sports",
      "festivals",
    ]);
    expect(categories.map((category) => category.sortOrder)).toEqual([1, 2, 3, 4, 5]);
  });

  it("builds four venues with ordered sections that reference them", () => {
    const { venues, sections } = makePlan();
    const venueIds = new Set(venues.map((venue) => venue.id));

    expect(venues.map((venue) => venue.name)).toEqual([
      "Kaohsiung Exhibition Center",
      "Grand Theater",
      "National Stadium",
      "Cuvillies Theater",
    ]);
    expect(venues).toHaveLength(4);
    expect(sections).toHaveLength(29);
    expect(sections.every((section) => venueIds.has(section.venueId))).toBe(true);

    const sectionsByVenue = new Map<string, string[]>();
    const ordersByVenue = new Map<string, number[]>();
    for (const section of sections) {
      const venueName = venues.find((venue) => venue.id === section.venueId)!.name;
      const names = sectionsByVenue.get(venueName) ?? [];
      names.push(section.name);
      sectionsByVenue.set(venueName, names);

      const orders = ordersByVenue.get(section.venueId) ?? [];
      orders.push(section.sortOrder);
      ordersByVenue.set(section.venueId, orders);
    }

    expect(sectionsByVenue.get("Kaohsiung Exhibition Center")).toEqual(["A1", "A2", "B1", "B2"]);
    expect(sectionsByVenue.get("Grand Theater")).toEqual([
      "A1",
      "A2",
      "A3",
      "B1",
      "B2",
      "B3",
      "C1",
      "C2",
      "C3",
      "C4",
      "C5",
    ]);
    expect(sectionsByVenue.get("National Stadium")).toEqual([
      "North Stand",
      "West Stand",
      "East Stand",
      "South Stand",
    ]);
    expect(sectionsByVenue.get("Cuvillies Theater")).toEqual([
      "Floor",
      "Middle Lodge",
      "Left Parterre Box",
      "Left Ring 1",
      "Left Ring 2",
      "Left Ring 3",
      "Right Parterre Box",
      "Right Ring 1",
      "Right Ring 2",
      "Right Ring 3",
    ]);

    // Grid venues have section map shapes/labels; the floorplan-sourced Cuvillies venue does not.
    const cuvillies = venues.find((venue) => venue.name === "Cuvillies Theater")!;
    const cuvilliesSections = sections.filter((section) => section.venueId === cuvillies.id);
    expect(
      sections
        .filter((section) => section.venueId !== cuvillies.id)
        .every(
          (section) =>
            section.mapPath !== null && section.labelX !== null && section.labelY !== null,
        ),
    ).toBe(true);
    expect(
      cuvilliesSections.every(
        (section) =>
          section.description === "" &&
          section.mapPath === null &&
          section.labelX === null &&
          section.labelY === null,
      ),
    ).toBe(true);

    for (const orders of ordersByVenue.values()) {
      expect([...orders].sort((a, b) => a - b)).toEqual(orders.map((_, index) => index + 1));
    }
  });

  it("generates seats deterministically for a fixed now and id sequence", () => {
    expect(makePlan()).toEqual(makePlan());
  });

  it("builds venue maps and seat totals for the new layout", () => {
    const plan = makePlan();
    const venueById = new Map(plan.venues.map((venue) => [venue.id, venue]));
    const sectionById = new Map(plan.sections.map((section) => [section.id, section]));

    expect(plan.seats).toHaveLength(8877);
    expect(plan.sections.filter((section) => section.mapPath !== null)).toHaveLength(19);

    const theater = plan.venues.find((venue) => venue.name === "Grand Theater")!;
    const theaterSections = plan.sections.filter((section) => section.venueId === theater.id);
    const seatCountsByTheaterSection = new Map<string, number>();
    for (const seat of plan.seats) {
      const section = sectionById.get(seat.sectionId);
      if (!section || section.venueId !== theater.id) continue;
      seatCountsByTheaterSection.set(
        section.name,
        (seatCountsByTheaterSection.get(section.name) ?? 0) + 1,
      );
    }

    expect(theaterSections.map((section) => section.name)).toEqual([
      "A1",
      "A2",
      "A3",
      "B1",
      "B2",
      "B3",
      "C1",
      "C2",
      "C3",
      "C4",
      "C5",
    ]);
    expect(["A1", "A2", "A3"].map((name) => seatCountsByTheaterSection.get(name))).toEqual([
      48, 48, 48,
    ]);
    expect(["B1", "B2", "B3"].map((name) => seatCountsByTheaterSection.get(name))).toEqual([
      96, 96, 96,
    ]);
    expect(
      ["C1", "C2", "C3", "C4", "C5"].map((name) => seatCountsByTheaterSection.get(name)),
    ).toEqual([120, 120, 120, 120, 120]);

    const cuvillies = plan.venues.find((venue) => venue.name === "Cuvillies Theater")!;
    expect(cuvillies.slug).toBe("cuvillies-theater");
    expect(cuvillies.capacity).toBe(525);
    expect(cuvillies.mapWidth).toBe(292);
    expect(cuvillies.mapHeight).toBe(318);
    expect(cuvillies.address).toBe("Residenzstraße 1, 80333 München-Altstadt-Lehel, Germany");
    expect(cuvillies.city).toBe("Munich");
    expect(cuvillies.region).toBe("München");
    expect(cuvillies.postalCode).toBe("80331");
    expect(cuvillies.mapUrl).toBe("https://www.residenz-muenchen.de");
    expect(cuvillies.transitNote).toBe(
      "Underground or suburban rail to Marienplatz or Odeonsplatz, a bus to Odeonsplatz, or a tram to Nationaltheater.",
    );
    expect(cuvillies.accessibilityContact).toBe(
      "https://www.residenz-muenchen.de/englisch/tourist/index.htm",
    );

    const cuvilliesSections = plan.sections.filter((section) => section.venueId === cuvillies.id);
    const seatCountsByCuvilliesSection = new Map<string, number>();
    for (const seat of plan.seats) {
      const section = sectionById.get(seat.sectionId);
      if (!section || section.venueId !== cuvillies.id) continue;
      seatCountsByCuvilliesSection.set(
        section.name,
        (seatCountsByCuvilliesSection.get(section.name) ?? 0) + 1,
      );
    }
    expect(cuvilliesSections.map((section) => section.name)).toEqual([
      "Floor",
      "Middle Lodge",
      "Left Parterre Box",
      "Left Ring 1",
      "Left Ring 2",
      "Left Ring 3",
      "Right Parterre Box",
      "Right Ring 1",
      "Right Ring 2",
      "Right Ring 3",
    ]);
    expect(
      cuvilliesSections.map((section) => seatCountsByCuvilliesSection.get(section.name)),
    ).toEqual([224, 11, 35, 37, 37, 36, 35, 37, 37, 36]);
    expect([...seatCountsByCuvilliesSection.values()].reduce((sum, count) => sum + count, 0)).toBe(
      525,
    );

    expect(plan.mapElements).toHaveLength(6);
    const elementsByVenue = new Map<string, SeedPlan["mapElements"]>();
    for (const element of plan.mapElements) {
      const venueName = venueById.get(element.venueId)!.name;
      const elements = elementsByVenue.get(venueName) ?? [];
      elements.push(element);
      elementsByVenue.set(venueName, elements);
    }

    expect(
      elementsByVenue.get("Kaohsiung Exhibition Center")?.map((element) => element.type),
    ).toEqual(["STAGE", "AISLE", "AISLE"]);
    expect(elementsByVenue.get("Grand Theater")?.map((element) => element.type)).toEqual(["STAGE"]);
    expect(elementsByVenue.get("National Stadium")?.map((element) => element.type)).toEqual([
      "PITCH",
    ]);

    const cuvilliesElements = elementsByVenue.get("Cuvillies Theater") ?? [];
    expect(cuvilliesElements).toHaveLength(1);
    expect(cuvilliesElements[0]).toMatchObject({
      type: "OTHER",
      name: "Outline",
      sortOrder: 1,
      x: null,
      y: null,
      width: null,
      height: null,
    });
    expect(cuvilliesElements[0]?.mapPath).toEqual(expect.any(String));
    expect(cuvilliesElements[0]?.mapPath?.startsWith("M")).toBe(true);
  });

  it("applies accessible seat overrides at the configured natural keys", () => {
    const plan = makePlan();
    const venueNameById = new Map(plan.venues.map((venue) => [venue.id, venue.name]));
    const venueIdBySection = new Map(plan.sections.map((section) => [section.id, section.venueId]));
    const accessibleByVenue = new Map<string, string[]>();

    for (const seat of plan.seats.filter((seat) => seat.seatType === SeatType.ACCESSIBLE)) {
      const venueName = venueNameById.get(venueIdBySection.get(seat.sectionId)!)!;
      const labels = accessibleByVenue.get(venueName) ?? [];
      labels.push(`${seat.rowLabel}${seat.seatNumber}`);
      accessibleByVenue.set(venueName, labels.sort());
    }

    expect(Object.fromEntries(accessibleByVenue)).toEqual({
      "Kaohsiung Exhibition Center": ["A1", "A1", "A2", "A2"],
      "Grand Theater": ["A1", "A2"],
      "National Stadium": [
        "A1",
        "A1",
        "A1",
        "A1",
        "A2",
        "A2",
        "A2",
        "A2",
        "A3",
        "A3",
        "A3",
        "A3",
        "A4",
        "A4",
        "A4",
        "A4",
      ],
      "Cuvillies Theater": ["12163", "12164"],
    });
    expect(
      plan.seats.every(
        (seat) =>
          seat.seatType === SeatType.ACCESSIBLE ||
          seat.seatType === SeatType.STANDARD ||
          seat.seatType === SeatType.VIP,
      ),
    ).toBe(true);
  });

  it("applies Cuvillies floorplan seat type rules", () => {
    const plan = makePlan();
    const cuvillies = plan.venues.find((venue) => venue.name === "Cuvillies Theater")!;
    const sectionById = new Map(plan.sections.map((section) => [section.id, section]));
    const cuvilliesSeats = plan.seats.filter(
      (seat) => sectionById.get(seat.sectionId)?.venueId === cuvillies.id,
    );

    expect(cuvilliesSeats).toHaveLength(525);

    const vipSeats = cuvilliesSeats.filter((seat) => seat.seatType === SeatType.VIP);
    const accessibleSeats = cuvilliesSeats.filter((seat) => seat.seatType === SeatType.ACCESSIBLE);
    const standardSeats = cuvilliesSeats.filter((seat) => seat.seatType === SeatType.STANDARD);

    expect(vipSeats).toHaveLength(60);
    expect(vipSeats.every((seat) => sectionById.get(seat.sectionId)?.name === "Floor")).toBe(true);
    expect(new Set(vipSeats.map((seat) => seat.rowLabel))).toEqual(new Set(["A", "B", "C", "D"]));
    expect(vipSeats.filter((seat) => seat.rowLabel === "A")).toHaveLength(15);
    expect(vipSeats.filter((seat) => seat.rowLabel === "B")).toHaveLength(14);
    expect(vipSeats.filter((seat) => seat.rowLabel === "C")).toHaveLength(15);
    expect(vipSeats.filter((seat) => seat.rowLabel === "D")).toHaveLength(16);

    expect(accessibleSeats.map((seat) => `${seat.rowLabel}-${seat.seatNumber}`).sort()).toEqual([
      "12-163",
      "12-164",
    ]);
    expect(accessibleSeats.every((seat) => sectionById.get(seat.sectionId)?.name === "Floor")).toBe(
      true,
    );

    expect(standardSeats).toHaveLength(463);
    expect(vipSeats.length + accessibleSeats.length + standardSeats.length).toBe(525);
  });

  it("builds at least 100 uniquely slugged events", () => {
    const plan = makePlan();
    const slugs = plan.events.map((event) => event.slug);

    expect(plan.events).toHaveLength(101);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(CURATED_SLUGS.size).toBe(15);
    expect(
      plan.events.every((event) => CURATED_SLUGS.has(event.slug) || /-\d{2}$/.test(event.slug)),
    ).toBe(true);
    expect(generatedEvents(plan)).toHaveLength(GENERATED_EVENT_COUNT);
  });

  it("keeps the curated event statuses and the ended harvest window", () => {
    const plan = makePlan();
    const bySlug = new Map(plan.events.map((event) => [event.slug, event]));

    expect([...CURATED_SLUGS].every((slug) => bySlug.has(slug))).toBe(true);
    expect(bySlug.get("mira-sol-night-bloom-tour")?.status).toBe(EventStatus.PUBLISHED);
    expect(bySlug.get("capital-derby")?.status).toBe(EventStatus.PUBLISHED);
    expect(bySlug.get("comedy-in-the-park")?.status).toBe(EventStatus.DRAFT);
    expect(bySlug.get("the-last-encore")?.status).toBe(EventStatus.CANCELLED);
    expect(bySlug.get("cuvillies-chamber-recital")?.status).toBe(EventStatus.PUBLISHED);
    expect(bySlug.get("harvest-music-festival")?.endsAt.getTime()).toBeLessThan(NOW.getTime());
  });

  it("rotates currency codes and time zones across generated events", () => {
    const plan = makePlan();
    const generated = generatedEvents(plan);
    const allCurrencies = new Set(plan.events.map((event) => event.currencyCode));
    const allTimeZones = new Set(plan.events.map((event) => event.timeZone));

    expect(allCurrencies.size).toBeGreaterThan(1);
    expect(allTimeZones.size).toBeGreaterThan(1);
    expect([...new Set(generated.map((event) => event.currencyCode))].sort()).toEqual(
      [...GENERATED_CURRENCIES].sort(),
    );
    expect([...new Set(generated.map((event) => event.timeZone))].sort()).toEqual(
      [...GENERATED_TIME_ZONES].sort(),
    );
  });

  it("uses all four event statuses, including within the generated events", () => {
    const plan = makePlan();
    const allStatuses = new Set(plan.events.map((event) => event.status));
    const generatedStatuses = new Set(generatedEvents(plan).map((event) => event.status));
    const expectedStatuses = [
      EventStatus.PUBLISHED,
      EventStatus.DRAFT,
      EventStatus.CANCELLED,
      EventStatus.POSTPONED,
    ].sort();

    expect(allStatuses.size).toBeGreaterThan(1);
    expect([...allStatuses].sort()).toEqual(expectedStatuses);
    expect([...generatedStatuses].sort()).toEqual(expectedStatuses);
  });

  it("rotates generated statuses by sequence index", () => {
    generatedEvents(makePlan()).forEach((event, index) => {
      const expected =
        index % 13 === 0
          ? EventStatus.CANCELLED
          : index % 17 === 0
            ? EventStatus.POSTPONED
            : index % 9 === 0
              ? EventStatus.DRAFT
              : EventStatus.PUBLISHED;

      expect(event.status, event.slug).toBe(expected);
    });
  });

  it("spaces generated starts two days apart and includes sold-out generated events", () => {
    const plan = makePlan();
    const bySlug = new Map(plan.events.map((event) => [event.slug, event]));
    const soldOut = bySlug.get("amber-orchestra-01")!;
    const partlySold = bySlug.get("blue-comedy-hour-02")!;
    const seatsByEventId = new Map<string, SeedPlan["eventSeats"]>();
    for (const seat of plan.eventSeats) {
      const seats = seatsByEventId.get(seat.eventId) ?? [];
      seats.push(seat);
      seatsByEventId.set(seat.eventId, seats);
    }

    // Seed events open at 19:30 Asia/Taipei, i.e. 11:30 UTC.
    const expectedFirstStart = new Date(NOW.getTime() + 150 * DAY_MS);
    expectedFirstStart.setUTCHours(11, 30, 0, 0);
    expect(soldOut.startsAt.getTime()).toBe(expectedFirstStart.getTime());
    expect(partlySold.startsAt.getTime() - soldOut.startsAt.getTime()).toBe(2 * DAY_MS);
    expect(
      seatsByEventId.get(soldOut.id)!.every((seat) => seat.status === EventSeatStatus.SOLD),
    ).toBe(true);
    expect(
      seatsByEventId.get(partlySold.id)!.some((seat) => seat.status === EventSeatStatus.AVAILABLE),
    ).toBe(true);
  });

  it("places one active feature and six active home events, with one expired placement", () => {
    const plan = makePlan();
    const active = plan.placements.filter(isActive);
    const featured = active.filter(
      (placement) => placement.type === EventPlacementType.HOME_FEATURED,
    );
    const homeEvents = active.filter(
      (placement) => placement.type === EventPlacementType.HOME_EVENTS,
    );
    const expired = plan.placements.filter((placement) => !isActive(placement));

    expect(plan.placements).toHaveLength(8);
    expect(
      plan.placements.every((placement) => CURATED_SLUGS.has(eventSlug(plan, placement.eventId)!)),
    ).toBe(true);
    expect(featured).toHaveLength(1);
    expect(eventSlug(plan, featured[0]!.eventId)).toBe("mira-sol-night-bloom-tour");
    expect(homeEvents.map((placement) => placement.sortOrder).sort((a, b) => a - b)).toEqual([
      1, 2, 3, 4, 5, 6,
    ]);
    expect(expired).toHaveLength(1);
    expect(eventSlug(plan, expired[0]!.eventId)).toBe("harvest-music-festival");
    expect(expired[0]!.endsAt?.getTime()).toBeLessThan(NOW.getTime());
  });

  it("makes the three most recently published events the fresh announcements", () => {
    const plan = makePlan();
    const recent = plan.events
      .filter((event) => event.publishedAt !== null)
      .sort((a, b) => b.publishedAt!.getTime() - a.publishedAt!.getTime())
      .slice(0, 3)
      .map((event) => event.slug);

    expect(recent).toEqual([
      "meridian-symphony-rachmaninoff",
      "paper-lanterns-a-new-play",
      "riverside-comedy-marathon",
    ]);
  });

  it("keeps capital-derby published and sold out while mira-sol seats stay available", () => {
    const plan = makePlan();
    const bySlug = new Map(plan.events.map((event) => [event.slug, event]));
    const derby = bySlug.get("capital-derby");
    const derbySeats = plan.eventSeats.filter((seat) => seat.eventId === derby?.id);
    const miraSeats = plan.eventSeats.filter(
      (seat) => seat.eventId === bySlug.get("mira-sol-night-bloom-tour")?.id,
    );

    expect(derby?.status).toBe(EventStatus.PUBLISHED);
    expect(derbySeats.length).toBeGreaterThan(0);
    expect(
      derbySeats.every((seat) => seat.status === EventSeatStatus.SOLD && seat.soldAt !== null),
    ).toBe(true);
    expect(
      miraSeats.some((seat) => seat.status === EventSeatStatus.AVAILABLE && seat.soldAt === null),
    ).toBe(true);
  });

  it("anchors publication and sales windows to the supplied now", () => {
    const plan = makePlan();
    const bySlug = new Map(plan.events.map((event) => [event.slug, event]));

    for (const slug of ["mira-sol-night-bloom-tour", "capital-derby", "lantern-festival-nights"]) {
      const event = bySlug.get(slug)!;
      expect(event.publishedAt!.getTime()).toBeLessThan(NOW.getTime());
      expect(event.salesStartsAt!.getTime()).toBeLessThan(NOW.getTime());
      expect(event.salesEndsAt!.getTime()).toBeGreaterThan(NOW.getTime());
    }

    for (const slug of [
      "meridian-symphony-rachmaninoff",
      "northbound-comedy-night",
      "sable-arcade",
      "riverside-comedy-marathon",
    ]) {
      expect(bySlug.get(slug)!.salesStartsAt!.getTime()).toBeGreaterThan(NOW.getTime());
    }

    expect(bySlug.get("harvest-music-festival")!.salesEndsAt!.getTime()).toBeLessThan(
      NOW.getTime(),
    );
    expect(bySlug.get("comedy-in-the-park")!.publishedAt).toBeNull();
  });

  it("builds the Cuvillies demo event with six explicit price tiers and rule-based seat assignment", () => {
    const plan = makePlan();
    const event = plan.events.find((candidate) => candidate.slug === "cuvillies-chamber-recital");
    const cuvillies = plan.venues.find((venue) => venue.name === "Cuvillies Theater")!;
    const sectionById = new Map(plan.sections.map((section) => [section.id, section]));
    const seatById = new Map(plan.seats.map((seat) => [seat.id, seat]));

    expect(event).toBeDefined();
    expect(event!.name).toBe("Cuvillies Chamber Recital");
    expect(event!.categoryId).toBe(
      plan.categories.find((category) => category.slug === "concerts")?.id,
    );
    expect(event!.venueId).toBe(cuvillies.id);
    expect(event!.status).toBe(EventStatus.PUBLISHED);
    expect(event!.currencyCode).toBe("EUR");
    expect(event!.timeZone).toBe("Europe/Berlin");
    expect(event!.publishedAt?.toISOString()).toBe("2026-06-05T02:00:00.000Z");
    expect(event!.salesStartsAt?.toISOString()).toBe("2026-06-08T02:00:00.000Z");
    expect(event!.salesEndsAt?.toISOString()).toBe("2026-07-14T15:59:00.000Z");
    expect(event!.startsAt.toISOString()).toBe("2026-07-15T11:30:00.000Z");
    expect(event!.endsAt.toISOString()).toBe("2026-07-15T13:30:00.000Z");
    expect(event!.doorsAt.toISOString()).toBe("2026-07-15T10:45:00.000Z");

    const tiers = plan.eventPriceTiers
      .filter((tier) => tier.eventId === event!.id)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    expect(tiers.map((tier) => [tier.name, tier.priceMinor, tier.sortOrder])).toEqual([
      ["VIP", 18000, 1],
      ["Premium Box/Ring (Rows 5-7)", 14000, 2],
      ["Regular Floor", 11000, 3],
      ["Box/Ring (Rows 1-4)", 8000, 4],
      ["Middle Lodge", 6000, 5],
      ["Accessible", 4500, 6],
    ]);

    const tierById = new Map(tiers.map((tier) => [tier.id, tier.name]));
    const eventSeats = plan.eventSeats.filter((seat) => seat.eventId === event!.id);
    expect(eventSeats).toHaveLength(525);

    const countsByTier = new Map<string, number>();
    for (const eventSeat of eventSeats) {
      const tierName = tierById.get(eventSeat.priceTierId)!;
      countsByTier.set(tierName, (countsByTier.get(tierName) ?? 0) + 1);

      const seat = seatById.get(eventSeat.seatId)!;
      const section = sectionById.get(seat.sectionId)!;
      expect(section.venueId).toBe(cuvillies.id);

      const isVipFloor = section.name === "Floor" && ["A", "B", "C", "D"].includes(seat.rowLabel);
      const isAccessible =
        section.name === "Floor" &&
        seat.rowLabel === "12" &&
        (seat.seatNumber === 163 || seat.seatNumber === 164);
      const isBoxRing = [
        "Left Parterre Box",
        "Right Parterre Box",
        "Left Ring 1",
        "Left Ring 2",
        "Left Ring 3",
        "Right Ring 1",
        "Right Ring 2",
        "Right Ring 3",
      ].includes(section.name);

      if (isAccessible) {
        expect(seat.seatType).toBe(SeatType.ACCESSIBLE);
        expect(tierName).toBe("Accessible");
      } else if (isVipFloor) {
        expect(seat.seatType).toBe(SeatType.VIP);
        expect(tierName).toBe("VIP");
      } else if (isBoxRing && ["5", "6", "7"].includes(seat.rowLabel)) {
        expect(tierName).toBe("Premium Box/Ring (Rows 5-7)");
      } else if (section.name === "Floor") {
        expect(seat.seatType).toBe(SeatType.STANDARD);
        expect(tierName).toBe("Regular Floor");
      } else if (isBoxRing && ["1", "2", "3", "4"].includes(seat.rowLabel)) {
        expect(tierName).toBe("Box/Ring (Rows 1-4)");
      } else if (section.name === "Middle Lodge") {
        expect(tierName).toBe("Middle Lodge");
      } else {
        throw new Error(
          `Unexpected Cuvillies seat assignment: ${section.name} ${seat.rowLabel}${seat.seatNumber}`,
        );
      }
    }

    expect(Object.fromEntries(countsByTier)).toEqual({
      VIP: 60,
      "Premium Box/Ring (Rows 5-7)": 120,
      "Regular Floor": 162,
      "Box/Ring (Rows 1-4)": 170,
      "Middle Lodge": 11,
      Accessible: 2,
    });

    // soldRatio 0.15 is applied but should leave some seats available.
    expect(eventSeats.some((seat) => seat.status === EventSeatStatus.AVAILABLE)).toBe(true);
    expect(eventSeats.some((seat) => seat.status === EventSeatStatus.SOLD)).toBe(true);
  });

  it("uses unique ids and references only rows present in the plan", () => {
    const plan = makePlan();
    const allIds = [
      ...plan.categories,
      ...plan.venues,
      ...plan.sections,
      ...plan.seats,
      ...plan.events,
      ...plan.placements,
      ...plan.eventSeats,
    ].map((row) => row.id);
    const categoryIds = new Set(plan.categories.map((row) => row.id));
    const venueIds = new Set(plan.venues.map((row) => row.id));
    const seatIds = new Set(plan.seats.map((row) => row.id));
    const eventIds = new Set(plan.events.map((row) => row.id));

    expect(new Set(allIds).size).toBe(allIds.length);
    expect(
      plan.events.every(
        (event) => categoryIds.has(event.categoryId) && venueIds.has(event.venueId),
      ),
    ).toBe(true);
    expect(plan.placements.every((placement) => eventIds.has(placement.eventId))).toBe(true);
    expect(
      plan.eventSeats.every((seat) => eventIds.has(seat.eventId) && seatIds.has(seat.seatId)),
    ).toBe(true);
  });

  it("prices every event seat positively and records soldAt only for sold seats", () => {
    const { eventSeats } = makePlan();

    expect(eventSeats.length).toBeGreaterThan(0);
    expect(eventSeats.every((seat) => seat.priceTierId.length > 0)).toBe(true);
    expect(
      eventSeats.every((seat) =>
        seat.status === EventSeatStatus.SOLD ? seat.soldAt !== null : seat.soldAt === null,
      ),
    ).toBe(true);
  });
});
