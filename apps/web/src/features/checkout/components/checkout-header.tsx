"use client";

import type { HoldDetailDto } from "@ticket-booking/types";
import { formatEventDateTime } from "@/lib/format";

interface CheckoutHeaderProps {
  hold: HoldDetailDto;
  isActive: boolean;
  onStepOneClick: () => void;
  stepOneBusy?: boolean;
}

export function CheckoutHeader({
  hold,
  isActive,
  onStepOneClick,
  stepOneBusy = false,
}: CheckoutHeaderProps) {
  return (
    <header data-slot="checkout-header" className="border-ash border-b pb-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="type-title-2 text-brand-ink">{hold.event.title}</p>
          <p className="type-small text-slate mt-1">
            {hold.event.venue.name}
            <span className="text-ash mx-2">/</span>
            <span className="tabular">
              {formatEventDateTime(hold.event.startsAt, hold.event.timeZone)}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-4">
          <p className="type-small text-slate" aria-label="Checkout steps">
            {isActive ? (
              <button
                type="button"
                className="text-brand-ink underline underline-offset-[3px] disabled:no-underline disabled:opacity-60"
                onClick={onStepOneClick}
                disabled={stepOneBusy}
              >
                1 Seats
              </button>
            ) : (
              <span className="text-slate">1 Seats</span>
            )}
            <span className="text-ash mx-2">/</span>
            <span className="border-brand-ink text-brand-ink border-b-2 pb-1">2 Confirm</span>
          </p>
        </div>
      </div>
    </header>
  );
}
