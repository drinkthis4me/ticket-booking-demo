"use client";

import { Button } from "@ticket-booking/ui/components/button";
import type { HoldDetailDto } from "@ticket-booking/types";
import { formatCheckoutTotal } from "../lib/format-checkout";

interface CheckoutCommitPanelProps {
  hold: HoldDetailDto;
  countdown: string;
  remainingMs: number;
  totalMs: number;
  isWarning: boolean;
  isActive: boolean;
  isExpired: boolean;
  cancelBusy: boolean;
  payBusy: boolean;
  onPay: () => void;
  onCancel: () => void;
  onSelectSeatsAgain: () => void;
}

export function CheckoutCommitPanel({
  hold,
  countdown,
  remainingMs,
  totalMs,
  isWarning,
  isActive,
  isExpired,
  cancelBusy,
  payBusy,
  onPay,
  onCancel,
  onSelectSeatsAgain,
}: CheckoutCommitPanelProps) {
  const totalLabel = formatCheckoutTotal(hold.totalMinor, hold.currencyCode);
  const progress = totalMs > 0 ? Math.max(0, Math.min(1, remainingMs / totalMs)) : 0;

  return (
    <aside
      aria-label="Commit booking"
      className="border-ash border bg-white p-6 md:sticky md:top-20"
    >
      <p className="type-caption text-slate">Total</p>
      <p className="type-price text-brand-ink tabular mt-2">{totalLabel}</p>

      {isActive && (
        <div className="mt-6" aria-label="Hold timer">
          <div className="flex items-baseline justify-between gap-4">
            <p className={`type-small tabular ${isWarning ? "text-signal" : "text-brand-ink"}`}>
              Seats held for {countdown}
            </p>
          </div>
          <div className="bg-ash mt-2 h-0.5 w-full" aria-hidden="true">
            <div
              className={`h-0.5 ${isWarning ? "bg-signal" : "bg-brand-ink"}`}
              style={{ width: `${progress * 100}%` }}
            />
          </div>
        </div>
      )}

      <div className="mt-6">
        {isExpired ? (
          <Button type="button" className="w-full" onClick={onSelectSeatsAgain}>
            Select seats again
          </Button>
        ) : (
          <Button
            type="button"
            className="w-full"
            disabled={!isActive || payBusy || cancelBusy}
            aria-busy={payBusy}
            onClick={onPay}
          >
            {payBusy ? "Recording booking…" : `Pay ${totalLabel}`}
          </Button>
        )}
      </div>

      {!isExpired && (
        <p className="type-caption text-slate mt-6">
          By selecting Pay you agree to the ticket terms.
        </p>
      )}

      {isActive && (
        <div className="mt-4">
          <button
            type="button"
            className="type-small text-brand-ink underline underline-offset-[3px] disabled:no-underline disabled:opacity-60"
            onClick={onCancel}
            disabled={cancelBusy}
            aria-busy={cancelBusy}
          >
            {cancelBusy ? "Releasing seats…" : "Cancel checkout"}
          </button>
          <p className="type-caption text-slate mt-2">
            Releases your seats and returns to seat selection.
          </p>
        </div>
      )}
    </aside>
  );
}
