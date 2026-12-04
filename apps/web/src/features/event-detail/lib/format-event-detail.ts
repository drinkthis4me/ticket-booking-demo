import type {
  EventDetailDto,
  SectionInventoryDto,
  TicketAvailabilityDto,
} from "@ticket-booking/types";

/**
 * Event-detail formatting. Dates always render in the venue's IANA time zone so
 * a buyer elsewhere still sees the local show time.
 */

const locale = "en-US";

type DateInput = string | Date;

function toDate(value: DateInput) {
  return value instanceof Date ? value : new Date(value);
}

function dateFormatter(timeZone: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(locale, { timeZone, ...options });
}

/** Long signature date: `Saturday, March 13, 2027, 8:00 PM ET`. */
export function formatDetailDate(iso: DateInput, timeZone: string) {
  const date = toDate(iso);
  const datePart = dateFormatter(timeZone, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date);
  const timePart = dateFormatter(timeZone, {
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "shortGeneric",
  }).format(date);

  return `${datePart}, ${timePart}`;
}

/** Clock time only: `7:00 PM`. */
export function formatDetailTime(iso: DateInput, timeZone: string) {
  return dateFormatter(timeZone, {
    hour: "numeric",
    minute: "2-digit",
  }).format(toDate(iso));
}

/** Compact on-sale stamp: `Feb 1, 10:00 AM ET`. */
export function formatSaleDate(iso: DateInput, timeZone: string) {
  return dateFormatter(timeZone, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "shortGeneric",
  }).format(toDate(iso));
}

/** `Washington, DC`; the region is omitted when the API does not publish one. */
export function formatVenueCity(venue: { city: string; region?: string }) {
  return [venue.city, venue.region].filter(Boolean).join(", ");
}

/** `All ages` or the published minimum age. */
export function formatAgeLine(minimumAge?: number) {
  return minimumAge === undefined ? "All ages" : `${minimumAge}+`;
}

/** The sentence line under the date and venue. */
export function formatDoorAndAgeLine(event: EventDetailDto) {
  const parts: string[] = [];

  if (event.doorsAt) {
    parts.push(`Doors ${formatDetailTime(event.doorsAt, event.timeZone)}`);
  }

  parts.push(formatAgeLine(event.minimumAge));

  return `${parts.join(". ")}.`;
}

export type SectionAvailabilityState =
  | { kind: "status"; variant: TicketAvailabilityDto; label: string }
  | { kind: "count"; label: string; remaining: number };

export function sectionAvailabilityLabel(section: SectionInventoryDto): SectionAvailabilityState {
  if (section.availability === "sold_out") {
    return { kind: "status", variant: "sold_out" as const, label: "Sold out" };
  }

  if (section.availability === "temporarily_unavailable") {
    return {
      kind: "status",
      variant: "temporarily_unavailable" as const,
      label: "Temporarily unavailable",
    };
  }

  if (section.remainingCount !== undefined) {
    return {
      kind: "count",
      label: `${section.remainingCount} left`,
      remaining: section.remainingCount,
    };
  }

  if (section.availability === "low") {
    return { kind: "status", variant: "low" as const, label: "Low availability" };
  }

  if (section.availability === "not_available") {
    return { kind: "status", variant: "not_available" as const, label: "Not available" };
  }

  return { kind: "status", variant: "available" as const, label: "Available" };
}

/** Metadata description, capped near the usual search-result length. */
export function eventMetaDescription(event: EventDetailDto) {
  const fallback = `${event.title} at ${event.venue.name} in ${formatVenueCity(event.venue)}.`;
  const description = event.description.trim() || fallback;

  return description.length > 160 ? `${description.slice(0, 157).trimEnd()}...` : description;
}
