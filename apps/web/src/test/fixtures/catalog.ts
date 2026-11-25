import type {
  CategoryDto,
  EventCatalogDto,
  EventSummaryDto,
  UserResponse,
} from "@ticket-booking/types";

/** Deterministic DTO fixtures for homepage tests. No clock or random values. */

export const catalogCategories: CategoryDto[] = [
  { slug: "concerts", name: "Concerts", eventCount: 128 },
  { slug: "comedy", name: "Comedy", eventCount: 46 },
  { slug: "theater", name: "Theater", eventCount: 31 },
  { slug: "sports", name: "Sports", eventCount: 52 },
  { slug: "festivals", name: "Festivals", eventCount: 18 },
];

export const catalogTotal = catalogCategories.reduce(
  (sum, category) => sum + category.eventCount,
  0,
);

export const featuredEvent: EventSummaryDto = {
  id: "11111111-1111-4111-8111-111111111111",
  slug: "mira-sol-night-bloom-tour",
  title: "Mira Sol: Night Bloom Tour",
  category: "concerts",
  startsAt: "2027-03-13T20:00:00-05:00",
  timeZone: "America/New_York",
  eventLifecycle: "upcoming",
  ticketing: {
    availability: "low",
    isDiscounted: false,
    startingPriceMinor: 6400,
    currencyCode: "USD",
  },
  venue: { name: "Meridian Theatre", city: "Washington, DC" },
  image: { src: "https://images.example.com/mira-sol.jpg", alt: "Mira Sol on stage" },
};

export const lowAvailabilityEvent: EventSummaryDto = {
  id: "22222222-2222-4222-8222-222222222222",
  slug: "harbor-lights-gala",
  title: "Harbor Lights Gala",
  category: "concerts",
  startsAt: "2027-04-03T19:00:00-04:00",
  timeZone: "America/New_York",
  eventLifecycle: "upcoming",
  ticketing: {
    availability: "low",
    isDiscounted: false,
    startingPriceMinor: 6400,
    currencyCode: "USD",
  },
  venue: { name: "Harbor Lights Pavilion", city: "Norfolk, VA" },
  image: { src: "https://images.example.com/harbor-lights.jpg", alt: "Harbor Lights Pavilion" },
};

export const soldOutEvent: EventSummaryDto = {
  id: "33333333-3333-4333-8333-333333333333",
  slug: "indigo-hours",
  title: "Indigo Hours",
  category: "theater",
  startsAt: "2027-04-10T19:30:00-04:00",
  timeZone: "America/New_York",
  eventLifecycle: "upcoming",
  ticketing: {
    availability: "sold_out",
    isDiscounted: false,
    startingPriceMinor: 3200,
    currencyCode: "USD",
  },
  venue: { name: "Lantern Hall", city: "Baltimore, MD" },
  image: { src: "https://images.example.com/indigo-hours.jpg", alt: "" },
};

export const notAvailableEvent: EventSummaryDto = {
  id: "44444444-4444-4444-8444-444444444444",
  slug: "capital-derby",
  title: "Capital Derby",
  category: "sports",
  startsAt: "2027-05-01T15:00:00-04:00",
  timeZone: "America/New_York",
  eventLifecycle: "upcoming",
  ticketing: {
    availability: "not_available",
    isDiscounted: false,
    onSaleAt: "2027-02-01T10:00:00-05:00",
    currencyCode: "USD",
  },
  venue: { name: "Capital Grounds", city: "Richmond, VA" },
  image: { src: "", alt: "" },
};

export const eventsOnSale: EventSummaryDto[] = [
  lowAvailabilityEvent,
  soldOutEvent,
  notAvailableEvent,
];

export const sableArcade: EventSummaryDto = {
  id: "55555555-5555-4555-8555-555555555555",
  slug: "sable-arcade",
  title: "Sable Arcade",
  category: "comedy",
  startsAt: "2027-04-03T20:00:00-04:00",
  timeZone: "America/New_York",
  eventLifecycle: "upcoming",
  ticketing: {
    availability: "available",
    isDiscounted: false,
    startingPriceMinor: 4500,
    currencyCode: "USD",
  },
  venue: { name: "Harbor Lights Pavilion", city: "Norfolk, VA" },
  image: { src: "https://images.example.com/sable-arcade.jpg", alt: "Sable Arcade marquee" },
};

export const copperLineRevue: EventSummaryDto = {
  id: "66666666-6666-4666-8666-666666666666",
  slug: "copper-line-revue",
  title: "Copper Line Revue",
  category: "festivals",
  startsAt: "2027-04-17T18:00:00-04:00",
  timeZone: "America/New_York",
  eventLifecycle: "upcoming",
  ticketing: {
    availability: "not_available",
    isDiscounted: false,
    onSaleAt: "2027-02-01T10:00:00-05:00",
    currencyCode: "USD",
  },
  venue: { name: "Copper Yard", city: "Richmond, VA" },
  image: { src: "https://images.example.com/copper-line.jpg", alt: "Copper Yard" },
};

export const northwestNightMarket: EventSummaryDto = {
  id: "77777777-7777-4777-8777-777777777777",
  slug: "northwest-night-market",
  title: "Northwest Night Market",
  category: "festivals",
  startsAt: "2027-05-08T17:00:00-04:00",
  timeZone: "America/New_York",
  eventLifecycle: "upcoming",
  ticketing: {
    availability: "available",
    isDiscounted: false,
    startingPriceMinor: 2800,
    currencyCode: "USD",
  },
  venue: { name: "Market Hall", city: "Washington, DC" },
  image: { src: "", alt: "" },
};

export const announcements: EventSummaryDto[] = [
  sableArcade,
  copperLineRevue,
  northwestNightMarket,
];

export const fullCatalog: EventCatalogDto = {
  categories: catalogCategories,
  featuredEvent,
  events: eventsOnSale,
  announcements,
};

export const emptyCatalog: EventCatalogDto = {
  categories: [],
  featuredEvent: null,
  events: [],
  announcements: [],
};

export const signedInUser: UserResponse = {
  id: "user-1",
  email: "james@example.com",
  emailVerified: false,
  name: null,
  role: [],
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};
