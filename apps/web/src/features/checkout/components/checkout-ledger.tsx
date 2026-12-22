import type { HoldDetailDto } from "@ticket-booking/types";
import { formatPrice } from "@/lib/format";
import { formatCheckoutTotal, formatSeatSummary } from "../lib/format-checkout";

interface CheckoutLedgerProps {
  hold: HoldDetailDto;
}

export function CheckoutLedger({ hold }: CheckoutLedgerProps) {
  const seatLines = formatSeatSummary(hold.seats);
  const unitPrice = hold.seats[0]?.priceMinor ?? 0;

  return (
    <section aria-label="Order review" className="bg-white">
      <div className="border-ash mt-6 border-t pt-4">
        <ul className="space-y-2">
          {seatLines.map((line) => (
            <li key={line} className="type-body text-brand-ink">
              {line}
            </li>
          ))}
        </ul>
      </div>

      <div className="border-ash mt-4 border-t pt-4">
        <div className="flex items-baseline justify-between gap-4">
          <p className="type-body text-brand-ink">
            {hold.seats.length} × {formatPrice(unitPrice, hold.currencyCode)}
          </p>
          <p className="type-body text-brand-ink tabular">
            {formatCheckoutTotal(hold.totalMinor, hold.currencyCode)}
          </p>
        </div>
        <p className="type-caption text-slate mt-3">Fees are included in the price you saw.</p>
      </div>
    </section>
  );
}
