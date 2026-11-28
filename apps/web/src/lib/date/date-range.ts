import type { DatePreset } from "@/features/event-list/lib/constants";

export type BrowseDateRange = {
  starts_after?: string;
  starts_before?: string;
};

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

/**
 * Build an ISO-8601 string with the offset of the user's browser clock.
 * `datetime-local` and react-day-picker values are local wall-clock dates, so
 * the offset must come from that date rather than from the server timezone.
 */
function toLocalIso(date: Date): string {
  const offsetMinutes = -date.getTimezoneOffset();
  const sign = offsetMinutes >= 0 ? "+" : "-";
  const absoluteOffset = Math.abs(offsetMinutes);
  const offsetHours = pad(Math.floor(absoluteOffset / 60));
  const offsetMins = pad(absoluteOffset % 60);

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}${sign}${offsetHours}:${offsetMins}`;
}

function localDate(
  year: number,
  month: number,
  day: number,
  hour = 0,
  minute = 0,
): Date | undefined {
  const date = new Date(year, month - 1, day, hour, minute, 0, 0);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day ||
    date.getHours() !== hour ||
    date.getMinutes() !== minute
  ) {
    return undefined;
  }

  return date;
}

export function dateTimeLocalToIso(value: string): string | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value.trim());
  if (!match) return undefined;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const date = localDate(year, month, day, hour, minute);

  return date ? toLocalIso(date) : undefined;
}

export function isoToDateTimeLocal(value: string | undefined): string {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Calendar dates are inclusive; the API interval is half-open. */
export function calendarDayToIso(date: Date, exclusiveEnd = false): string {
  const local = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() + (exclusiveEnd ? 1 : 0),
    0,
    0,
    0,
    0,
  );

  if (Number.isNaN(local.getTime())) {
    throw new Error("Invalid calendar date");
  }

  return toLocalIso(local);
}

export function presetDateRange(preset: DatePreset, now = new Date()): BrowseDateRange {
  if (preset === "this-month") {
    const start = localDate(now.getFullYear(), now.getMonth() + 1, 1);
    const end = localDate(now.getFullYear(), now.getMonth() + 2, 1);

    if (!start || !end) return {};

    return { starts_after: toLocalIso(start), starts_before: toLocalIso(end) };
  }

  const weekday = (now.getDay() + 6) % 7;
  const monday = localDate(now.getFullYear(), now.getMonth() + 1, now.getDate() - weekday);
  const nextMonday = localDate(now.getFullYear(), now.getMonth() + 1, now.getDate() - weekday + 7);

  if (!monday || !nextMonday) return {};

  return { starts_after: toLocalIso(monday), starts_before: toLocalIso(nextMonday) };
}

export function isValidDateRange(range: BrowseDateRange): boolean {
  const after = range.starts_after ? Date.parse(range.starts_after) : undefined;
  const before = range.starts_before ? Date.parse(range.starts_before) : undefined;

  if (
    (after !== undefined && Number.isNaN(after)) ||
    (before !== undefined && Number.isNaN(before))
  ) {
    return false;
  }

  if (after !== undefined && before !== undefined) {
    return after < before;
  }

  return true;
}

export function formatDateRangeLabel(range: BrowseDateRange): string {
  const formatter = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

  if (range.starts_after && range.starts_before) {
    const after = new Date(range.starts_after);
    const before = new Date(range.starts_before);

    if (!Number.isNaN(after.getTime()) && !Number.isNaN(before.getTime())) {
      return `${formatter.format(after)} – ${formatter.format(before)}`;
    }
  }

  if (range.starts_after) {
    return `From ${formatter.format(new Date(range.starts_after))}`;
  }

  if (range.starts_before) {
    return `Until ${formatter.format(new Date(range.starts_before))}`;
  }

  return "Any date";
}
