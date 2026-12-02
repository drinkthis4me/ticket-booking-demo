import type { EventDetailDto, EventSectionDto } from "@ticket-booking/types";

/** Deterministic event-detail DTO fixtures. No clock or random values. */

const SECTION_ID_PREFIX = "f1000000-0000-4000-8000-";

/** UUIDv4 section id derived from its index, so repeated sections stay unique. */
function sectionId(index: number) {
  return `${SECTION_ID_PREFIX}${String(index).padStart(12, "0")}`;
}

export function makeEventSection(
  index = 0,
  overrides: Partial<EventSectionDto> = {},
): EventSectionDto {
  return {
    id: sectionId(index),
    name: "Orchestra",
    priceMinor: 6400,
    capacity: 500,
    availability: "available",
    ...overrides,
  };
}

export const eventDetailSections: EventSectionDto[] = [
  makeEventSection(0, { name: "Orchestra", priceMinor: 6400, availability: "available" }),
  makeEventSection(1, {
    name: "Mezzanine",
    priceMinor: 5200,
    availability: "low",
    remainingCount: 12,
  }),
  makeEventSection(2, { name: "Balcony", priceMinor: undefined, availability: "sold_out" }),
];

export const eventDetail: EventDetailDto = {
  id: "3f3a9a1e-6c2d-4f8b-9a12-7d5e0b2c4f60",
  slug: "mira-sol-night-bloom-tour",
  title: "Mira Sol: Night Bloom Tour",
  subtitle: "Night Bloom Tour",
  description:
    "Mira Sol brings the Night Bloom Tour to Meridian Theatre for one night. Doors open early with a full bar in the lobby.\n\nThe set runs two hours with a short intermission. All seats are assigned.",
  category: { slug: "concerts", name: "Concerts", eventCount: 128 },
  eventLifecycle: "upcoming",
  startsAt: "2027-03-13T20:00:00-05:00",
  endsAt: "2027-03-13T22:00:00-05:00",
  doorsAt: "2027-03-13T19:00:00-05:00",
  minimumAge: 21,
  timeZone: "America/New_York",
  venue: {
    id: "7a1f0c2e-9b3d-4e5f-8a6b-1c2d3e4f5a6b",
    slug: "meridian-theatre",
    name: "Meridian Theatre",
    address: "1234 Meridian Ave NW",
    city: "Washington",
    region: "DC",
    postalCode: "20005",
    mapUrl: "https://maps.example.com/meridian-theatre",
    transitNote: "Two blocks from Metro Center.",
    accessibilityContact: "access@meridiantheatre.example",
    capacity: 1200,
  },
  images: {
    cover: {
      src: "https://images.example.com/mira-sol.jpg",
      alt: "Mira Sol on stage",
    },
  },
  ticketing: {
    availability: "available",
    onSaleAt: "2027-02-01T10:00:00-05:00",
    startingPriceMinor: 6400,
    currencyCode: "USD",
    minTicketsPerOrder: 1,
    maxTicketsPerOrder: 8,
    waitlistEnabled: false,
    reminderEnabled: false,
  },
  sections: eventDetailSections,
};

export type EventDetailOverrides = Omit<
  Partial<EventDetailDto>,
  "ticketing" | "venue" | "category" | "images" | "sections"
> & {
  ticketing?: Partial<EventDetailDto["ticketing"]>;
  venue?: Partial<EventDetailDto["venue"]>;
  category?: Partial<EventDetailDto["category"]>;
  images?: EventDetailDto["images"];
  sections?: EventDetailDto["sections"];
};

export function makeEventDetail(overrides: EventDetailOverrides = {}): EventDetailDto {
  return {
    ...eventDetail,
    ...overrides,
    category: { ...eventDetail.category, ...overrides.category },
    venue: { ...eventDetail.venue, ...overrides.venue },
    images: overrides.images ?? eventDetail.images,
    ticketing: { ...eventDetail.ticketing, ...overrides.ticketing },
    sections: overrides.sections ?? eventDetail.sections,
  };
}
