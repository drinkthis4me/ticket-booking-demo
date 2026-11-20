import { formatPrice } from "@/lib/format";

type PriceProps = {
  amountMinor: number;
  currency?: string;
  /** Prefixes the amount with the 12px slate `From` label. */
  showFrom?: boolean;
  /** Adds the 12px slate `incl. fees` note. */
  showNote?: boolean;
};

/** Right-aligned row price: 16/600 tabular, with optional From and fee note. */
export function Price({
  amountMinor,
  currency = "USD",
  showFrom = false,
  showNote = false,
}: PriceProps) {
  return (
    <span className="tabular inline-flex flex-col items-end text-right">
      <span className="text-brand-ink text-base font-semibold">
        {showFrom ? <span className="type-caption text-slate font-medium">From </span> : null}
        {formatPrice(amountMinor, currency)}
      </span>
      {showNote ? <span className="type-caption text-slate">incl. fees</span> : null}
    </span>
  );
}
