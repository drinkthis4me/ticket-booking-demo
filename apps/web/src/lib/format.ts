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
export function formatRowDate(iso: DateInput, timeZone: string, now: Date) {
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
export function formatAnnouncementDate(iso: DateInput, timeZone: string, now: Date) {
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
 * Number of decimal places in the stored minor unit. The API stores TWD in
 * whole dollars even though ISO 4217 gives it two digits; every other currency
 * uses the standard currency digits (USD/EUR: 2, JPY: 0, KWD: 3).
 */
function currencyFractionDigits(currency: string) {
  if (currency === "TWD") {
    return 0;
  }

  return (
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
    }).resolvedOptions().maximumFractionDigits ?? 2
  );
}

/**
 * All-in price in the currency's own minor unit. Whole amounts print `$64`;
 * pass `alwaysShowCents` for totals that need the currency's full precision
 * (`$128.00`, but `NT$12,800` for whole-TWD amounts).
 */
export function formatPrice(
  minor: number,
  currency = "USD",
  options?: { alwaysShowCents?: boolean },
) {
  const fractionDigits = currencyFractionDigits(currency);
  const amount = minor / 10 ** fractionDigits;
  const showFraction =
    fractionDigits > 0 && (options?.alwaysShowCents === true || !Number.isInteger(amount));

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: showFraction ? fractionDigits : 0,
    maximumFractionDigits: showFraction ? fractionDigits : 0,
  }).format(amount);
}
