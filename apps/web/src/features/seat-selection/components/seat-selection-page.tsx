"use client";

import { useMemo, useState } from "react";
import type { SeatDto, SeatMapDto } from "@ticket-booking/types";

import {
  createInitialSeatSelectionState,
  focusPriceTier,
  removeSeat,
  setActiveTab,
  toggleSeat,
  type CartSeat,
  type SeatSelectionState,
} from "../lib/seat-selection-state";
import { SeatListView } from "./seat-list-view";
import { SeatMapLegend } from "./seat-map-legend";
import { SeatMapViewport } from "./seat-map-viewport";
import { SeatSelectionHeader } from "./seat-selection-header";
import { SeatSelectionPanel } from "./seat-selection-panel";

interface SeatSelectionPageProps {
  seatMap: SeatMapDto;
}

export function SeatSelectionPage({ seatMap }: SeatSelectionPageProps) {
  const [state, setState] = useState<SeatSelectionState>(() => createInitialSeatSelectionState());
  const [view, setView] = useState<"map" | "list">("map");

  const selectedEventSeatIds = useMemo(
    () => new Set(state.cart.map((seat) => seat.eventSeatId)),
    [state.cart],
  );

  const priceByTierId = useMemo(
    () => new Map(seatMap.priceTiers.map((tier) => [tier.id, tier])),
    [seatMap.priceTiers],
  );

  const snapshotLabel = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: seatMap.event.timeZone,
    timeZoneName: "short",
  }).format(new Date(seatMap.asOf));

  function onToggleSeat(seat: SeatDto, section: { id: string; name: string }) {
    const tier = seat.priceTierId ? priceByTierId.get(seat.priceTierId) : undefined;
    if (!seat.eventSeatId || !tier) {
      setState((current) => ({
        ...current,
        notice: "This seat is not available for purchase.",
      }));
      return;
    }

    const cartSeat: CartSeat = {
      eventSeatId: seat.eventSeatId,
      seatId: seat.seatId,
      sectionId: section.id,
      sectionName: section.name,
      rowLabel: seat.rowLabel,
      seatNumber: seat.seatNumber,
      seatType: seat.seatType,
      priceMinor: tier.priceMinor,
      currencyCode: tier.currencyCode,
      availability: seat.availability,
    };

    setState((current) => toggleSeat(current, cartSeat).state);
  }

  return (
    <main
      className="bg-paper fixed inset-x-0 top-14 bottom-0 z-10 overflow-auto md:top-16 lg:overflow-hidden"
      data-slot="seat-selection-page"
    >
      <div className="page-container flex min-h-full flex-col py-4 md:py-6 lg:h-full lg:min-h-0">
        <SeatSelectionHeader event={seatMap.event} />

        <div className="border-ash mt-4 grid gap-0 border lg:min-h-0 lg:flex-1 lg:grid-cols-12">
          <section
            className="border-ash flex min-h-105 flex-col overflow-hidden border-b lg:col-span-8 lg:min-h-0 lg:border-r lg:border-b-0"
            aria-label="Seat map"
          >
            <div className="border-ash flex items-center justify-between gap-4 border-b px-4 py-3">
              <p className="type-caption text-slate tabular">Snapshot {snapshotLabel}</p>
              <button
                type="button"
                className="type-caption text-brand-ink underline underline-offset-[3px]"
                onClick={() => setView((current) => (current === "map" ? "list" : "map"))}
              >
                {view === "map" ? "List view" : "Map view"}
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-hidden">
              {view === "map" ? (
                <SeatMapViewport
                  seatMap={seatMap}
                  selectedEventSeatIds={selectedEventSeatIds}
                  focusedPriceTierId={state.focusedPriceTierId}
                  onToggleSeat={onToggleSeat}
                />
              ) : (
                <div className="h-full overflow-auto">
                  <SeatListView
                    seatMap={seatMap}
                    selectedEventSeatIds={selectedEventSeatIds}
                    focusedPriceTierId={state.focusedPriceTierId}
                    onToggleSeat={onToggleSeat}
                  />
                </div>
              )}
            </div>

            <div className="border-ash border-t px-4 py-3">
              <SeatMapLegend />
            </div>
          </section>

          <div className="min-h-0 overflow-hidden lg:col-span-4">
            <SeatSelectionPanel
              seatMap={seatMap}
              state={state}
              onTabChange={(tab) => setState((current) => setActiveTab(current, tab))}
              onFocusPriceTier={(priceTierId) => {
                setState((current) => focusPriceTier(current, priceTierId));
                setView("map");
              }}
              onRemoveSeat={(eventSeatId) =>
                setState((current) => removeSeat(current, eventSeatId))
              }
              onContinue={() => {
                // Hold creation/checkout is a follow-up dependency.
                setState((current) => ({
                  ...current,
                  notice:
                    "Checkout is not connected yet. Seat selection is ready; hold creation will be added next.",
                }));
              }}
            />
          </div>
        </div>
      </div>
    </main>
  );
}
