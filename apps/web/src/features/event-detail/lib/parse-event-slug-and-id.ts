import { eventIdSchema } from "@ticket-booking/types";

export type ParsedEventSegment = {
  id: string;
  /**
   * Slug hint from the URL. Empty when the segment contains only the id; the
   * page canonicalizes to the API slug after loading.
   */
  slug: string;
};

const UUID_AT_END = /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

/**
 * Splits `/events/{slug}-{id}`. The slug is only a URL hint: the event is
 * fetched by id, then the page redirects to the API slug when they differ.
 */
export function parseEventSlugAndId(segment: string): ParsedEventSegment | null {
  const match = UUID_AT_END.exec(segment);

  if (!match) {
    return null;
  }

  const id = match[1];
  const matchIndex = match.index;

  if (id === undefined || !eventIdSchema.safeParse(id).success) {
    return null;
  }

  const hasSlugSeparator = matchIndex === 0 || segment[matchIndex - 1] === "-";

  if (!hasSlugSeparator) {
    return null;
  }

  return {
    id,
    slug: matchIndex === 0 ? "" : segment.slice(0, matchIndex - 1),
  };
}
