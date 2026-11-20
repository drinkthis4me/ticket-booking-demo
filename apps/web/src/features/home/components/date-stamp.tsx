import { formatDateStamp } from "@/lib/format";

type DateStampProps = {
  startsAt: string;
  timeZone: string;
  /** Locks the 48px column instead of stepping up to 64px at `md`. */
  compact?: boolean;
  /** Both lines in Brand Ink for the image fallback. */
  tone?: "default" | "ink";
};

/**
 * The signature date stamp: weekday over month and day, two 12px lines.
 * The visual lines are hidden from assistive tech and replaced by one
 * readable date.
 */
export function DateStamp({
  startsAt,
  timeZone,
  compact = false,
  tone = "default",
}: DateStampProps) {
  const { weekday, monthDay } = formatDateStamp(startsAt, timeZone);
  const ink = tone === "ink";

  return (
    <span className={`tabular inline-flex shrink-0 flex-col ${compact ? "w-12" : "w-12 md:w-16"}`}>
      <span className="sr-only">
        {weekday}, {monthDay}
      </span>
      <span aria-hidden="true" className="type-caption text-brand-ink font-semibold">
        {weekday}
      </span>
      <span
        aria-hidden="true"
        className={`type-caption font-medium ${ink ? "text-brand-ink" : "text-slate"}`}
      >
        {monthDay}
      </span>
    </span>
  );
}
