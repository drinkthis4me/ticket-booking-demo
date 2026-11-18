/**
 * Date and price formatting for listing surfaces.
 *
 * Every helper formats in the venue's IANA time zone so a buyer in another
 * state still sees the local show time. Callers that render numbers must add
 * the `.tabular` utility.
 */

const locale = "en-US";

type DateInput = string | Date;

function toDate(value: DateInput) {
  return value instanceof Date ? value : new Date(value);
}

function dateFormatter(timeZone: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(locale, { timeZone, ...options });
}

/** Stacked signature stamp: `Sat` over `Mar 13`. */
export function formatDateStamp(iso: DateInput, timeZone: string) {
  const date = toDate(iso);

  return {
    weekday: dateFormatter(timeZone, { weekday: "short" }).format(date),
    monthDay: dateFormatter(timeZone, { month: "short", day: "numeric" }).format(date),
  };
}

function moreThanTwelveMonthsAway(date: Date, now: Date) {
  const threshold = new Date(now.getTime());
  threshold.setUTCFullYear(threshold.getUTCFullYear() + 1);
  return date.getTime() > threshold.getTime();
}

/** Row and card date: `Sat, Mar 13`, with the year only beyond 12 months. */
export function formatRowDate(iso: DateInput, timeZone: string, now: Date = new Date()) {
  const date = toDate(iso);
  const options: Intl.DateTimeFormatOptions = {
    weekday: "short",
    month: "short",
    day: "numeric",
  };

  if (moreThanTwelveMonthsAway(date, now)) {
    options.year = "numeric";
  }

  return dateFormatter(timeZone, options).format(date);
}

/** Editorial card date, using the same 12-month year rule as rows. */
export function formatAnnouncementDate(iso: DateInput, timeZone: string, now: Date = new Date()) {
  return formatRowDate(iso, timeZone, now);
}

/** Hero caption: `Sat, Mar 13, 8:00 PM ET`. */
export function formatEventDateTime(iso: DateInput, timeZone: string) {
  return dateFormatter(timeZone, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "shortGeneric",
  }).format(toDate(iso));
}

/**
 * All-in price. Whole dollars print `$64`; pass `alwaysShowCents` for totals
 * and line items that must show the exact amount (`$128.00`).
 */
export function formatPrice(
  minor: number,
  currency = "USD",
  options?: { alwaysShowCents?: boolean },
) {
  const showCents = options?.alwaysShowCents === true || minor % 100 !== 0;

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: showCents ? 2 : 0,
    maximumFractionDigits: showCents ? 2 : 0,
  }).format(minor / 100);
}
