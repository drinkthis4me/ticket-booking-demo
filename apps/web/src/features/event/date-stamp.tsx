import { formatDateStamp } from "@/lib/format";

type DateStampProps = {
  startsAt: string;
  timeZone: string;
  /** Brand Ink for image-fallback contexts; slate by default. */
  tone?: "default" | "ink";
};

/**
 * One-line date stamp: "Sat, Mar 13" in slate, tabular. Used under venue in
 * event rows and in the image fallback (tone="ink").
 */
export function DateStamp({ startsAt, timeZone, tone = "default" }: DateStampProps) {
  const { weekday, monthDay } = formatDateStamp(startsAt, timeZone);
  const ink = tone === "ink";

  return (
    <span className={`tabular type-caption ${ink ? "text-brand-ink" : "text-slate"}`}>
      {weekday}, {monthDay}
    </span>
  );
}
