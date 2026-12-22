import type { SeatMapDto } from "@ticket-booking/types";
import { Button } from "@ticket-booking/ui/components/button";

import { formatPrice } from "@/lib/format";

import {
  canContinueToPayment,
  cartTotalMinor,
  hasUnavailableSeats,
  ticketCount,
  type SeatSelectionState,
} from "../lib/seat-selection-state";

interface SeatSelectionPanelProps {
  seatMap: SeatMapDto;
  state: SeatSelectionState;
  onTabChange: (tab: "priceTiers" | "cart") => void;
  onFocusPriceTier: (priceTierId: string) => void;
  onRemoveSeat: (eventSeatId: string) => void;
  onContinue: () => void;
  continueBusy?: boolean;
}

interface PriceTierGroup {
  id: string;
  name: string;
  priceMinor: number;
  currencyCode: string;
  availableCount: number;
}

function buildPriceTierGroups(seatMap: SeatMapDto): PriceTierGroup[] {
  const availableByTier = new Map<string, number>();
  for (const section of seatMap.sections) {
    for (const seat of section.seats) {
      if (seat.availability !== "available" || !seat.priceTierId) continue;
      availableByTier.set(seat.priceTierId, (availableByTier.get(seat.priceTierId) ?? 0) + 1);
    }
  }

  return [...seatMap.priceTiers]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((tier) => ({
      id: tier.id,
      name: tier.name,
      priceMinor: tier.priceMinor,
      currencyCode: tier.currencyCode,
      availableCount: availableByTier.get(tier.id) ?? 0,
    }));
}

export function SeatSelectionPanel({
  seatMap,
  state,
  onTabChange,
  onFocusPriceTier,
  onRemoveSeat,
  onContinue,
  continueBusy = false,
}: SeatSelectionPanelProps) {
  const currencyCode = seatMap.priceTiers[0]?.currencyCode ?? "USD";
  const total = cartTotalMinor(state);
  const count = ticketCount(state);
  const canContinue = canContinueToPayment(state);
  const priceTierGroups = buildPriceTierGroups(seatMap);

  return (
    <aside
      data-slot="seat-selection-panel"
      className="flex h-full min-h-0 flex-col bg-white p-6"
      aria-label="Seat selection"
    >
      <div
        className="border-ash flex shrink-0 gap-4 border-b"
        role="tablist"
        aria-label="Selection panel"
      >
        <button
          type="button"
          role="tab"
          aria-selected={state.activeTab === "priceTiers"}
          className={`type-small pb-3 ${
            state.activeTab === "priceTiers"
              ? "border-brand-ink text-brand-ink -mb-px border-b-2"
              : "text-slate"
          }`}
          onClick={() => onTabChange("priceTiers")}
        >
          Prices
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={state.activeTab === "cart"}
          className={`type-small pb-3 ${
            state.activeTab === "cart"
              ? "border-brand-ink text-brand-ink -mb-px border-b-2"
              : "text-slate"
          }`}
          onClick={() => onTabChange("cart")}
        >
          Cart
        </button>
      </div>

      {/* oxlint-disable jsx-a11y/prefer-tag-over-role */}
      {state.notice && (
        <p
          role="status"
          aria-live="polite"
          className="type-small border-ash bg-paper text-brand-ink mt-4 shrink-0 border px-3 py-2"
        >
          {state.notice}
        </p>
      )}

      <div className="mt-4 min-h-0 flex-1 overflow-y-auto pr-1">
        {state.activeTab === "priceTiers" ? (
          <ul className="divide-ash divide-y">
            {priceTierGroups.map((tier) => {
              const focused = state.focusedPriceTierId === tier.id;
              return (
                <li key={tier.id} className="py-3">
                  <button
                    type="button"
                    aria-pressed={focused}
                    className="flex w-full items-start justify-between gap-3 text-left"
                    onClick={() => onFocusPriceTier(tier.id)}
                  >
                    <span className="flex items-start gap-2">
                      <span
                        aria-hidden="true"
                        className={`mt-1 inline-block h-3 w-3 shrink-0 rounded-full border ${
                          focused ? "border-brand-red bg-brand-red" : "border-ash bg-white"
                        }`}
                      />
                      <span>
                        <span className="type-small text-brand-ink block">{tier.name}</span>
                        <span className="type-caption text-slate mt-1 block">
                          {tier.availableCount} seats left
                        </span>
                      </span>
                    </span>
                    <span className="type-small text-brand-ink tabular">
                      {formatPrice(tier.priceMinor, tier.currencyCode)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <div>
            {state.cart.length === 0 ? (
              <p className="type-small text-slate">No seats selected yet.</p>
            ) : (
              <ul className="divide-ash divide-y">
                {state.cart.map((seat) => (
                  <li
                    key={seat.eventSeatId}
                    className="flex items-start justify-between gap-3 py-3"
                  >
                    <div>
                      <p className="type-small text-brand-ink">
                        {seat.sectionName}, {seat.rowLabel} - {seat.seatNumber}
                      </p>
                      <p className="type-caption text-slate tabular mt-1">
                        {formatPrice(seat.priceMinor, seat.currencyCode)}
                      </p>
                      {seat.availability !== "available" ? (
                        <p className="type-caption text-signal mt-1">No longer available</p>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      className="type-caption text-brand-ink underline underline-offset-[3px]"
                      onClick={() => onRemoveSeat(seat.eventSeatId)}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      <div className="border-ash mt-4 shrink-0 border-t pt-4">
        <div className="flex items-baseline justify-between gap-4">
          <p className="type-small text-slate">Subtotal</p>
          <p className="type-small text-brand-ink tabular">{formatPrice(total, currencyCode)}</p>
        </div>
        <p className="type-caption text-slate mt-1">Fees included</p>
        <p className="type-caption text-slate mt-1">
          {count} {count === 1 ? "ticket" : "tickets"}
        </p>

        <div className="mt-4">
          <Button
            type="button"
            className="w-full"
            disabled={!canContinue || continueBusy}
            aria-busy={continueBusy}
            onClick={onContinue}
          >
            {continueBusy ? "Holding seats..." : "Continue to payment"}
          </Button>
        </div>
        {!canContinue && state.cart.length > 0 && hasUnavailableSeats(state) && (
          <p className="type-caption text-signal mt-2">Remove unavailable seats to continue.</p>
        )}
      </div>
    </aside>
  );
}
