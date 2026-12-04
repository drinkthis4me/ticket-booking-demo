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

  it("builds three venues with ordered sections that reference them", () => {
    const { venues, sections } = makePlan();
    const venueIds = new Set(venues.map((venue) => venue.id));

    expect(venues.map((venue) => venue.name)).toEqual([
      "Kaohsiung Exhibition Center",
      "Grand Theater",
      "National Stadium",
    ]);
    expect(venues).toHaveLength(3);
    expect(sections).toHaveLength(19);
    expect(sections.every((section) => venueIds.has(section.venueId))).toBe(true);
    expect(sections.every((section) => section.mapPath !== null)).toBe(true);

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

    expect(plan.seats).toHaveLength(8352);
    expect(plan.sections.every((section) => section.mapPath !== null)).toBe(true);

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

    expect(plan.mapElements).toHaveLength(5);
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

  it("builds at least 100 uniquely slugged events", () => {
    const plan = makePlan();
    const slugs = plan.events.map((event) => event.slug);

    expect(slugs.length).toBeGreaterThanOrEqual(100);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(CURATED_SLUGS.size).toBe(14);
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
