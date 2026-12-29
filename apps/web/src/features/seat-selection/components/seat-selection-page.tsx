"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { SeatDto, SeatMapDto } from "@ticket-booking/types";
import { FetchError } from "ofetch";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@ticket-booking/ui/components/dialog";
import { Button } from "@ticket-booking/ui/components/button";

import { getProblemDetails } from "@/lib/api/problem";
import { checkoutHoldHref, eventSeatsHref, signInHref, signUpHref } from "@/lib/routes";
import { useAuthStore } from "@/providers/auth-store-provider";
import { createHold } from "@/features/checkout/lib/hold-client";

import {
  createInitialSeatSelectionState,
  focusPriceTier,
  removeSeat,
  setActiveTab,
  toggleSeat,
  type CartSeat,
  type SeatSelectionState,
} from "../lib/seat-selection-state";
import {
  clearPendingSelection,
  createRequestKey,
  readPendingSelection,
  writePendingSelection,
} from "../lib/pending-selection";

import { SeatListView } from "./seat-list-view";
import { SeatMapLegend } from "./seat-map-legend";
import { SeatMapViewport } from "./seat-map-viewport";
import { SeatSelectionHeader } from "./seat-selection-header";
import { SeatSelectionPanel } from "./seat-selection-panel";

interface SeatSelectionPageProps {
  seatMap: SeatMapDto;
}

type SeatLocation = {
  seat: SeatDto;
  section: {
    id: string;
    name: string;
  };
};

// An older pending selection is discarded instead of being held automatically.
const PENDING_SELECTION_TTL_MS = 15 * 60 * 1000;

function toCartSeat(
  seatMap: SeatMapDto,
  seat: SeatDto,
  section: SeatLocation["section"],
): CartSeat | null {
  if (!seat.eventSeatId) return null;

  const tier = seat.priceTierId
    ? seatMap.priceTiers.find((item) => item.id === seat.priceTierId)
    : undefined;

  if (!tier) return null;

  return {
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
}

function holdErrorMessage(error: unknown): string {
  if (!(error instanceof FetchError)) {
    return "We couldn’t reserve these seats. Check your connection and try again.";
  }

  const status = error.statusCode ?? error.status;
  const problem = getProblemDetails(error);
  const code = problem?.code;

  if (status === 401) {
    return "Your session has expired. Please sign in again.";
  }

  if (code === "SEAT_NOT_AVAILABLE" || (status === 409 && code !== "IDEMPOTENCY_KEY_REUSED")) {
    return "One or more selected seats are no longer available. Please review your selection.";
  }

  if (code === "SALES_NOT_AVAILABLE") {
    return "Ticket sales aren’t available for this event right now.";
  }

  if (code === "IDEMPOTENCY_KEY_REUSED") {
    return "Your reservation request could not be verified. Please try selecting your seats again.";
  }

  if (code === "HOLD_SERVICE_UNAVAILABLE" || (status !== undefined && status >= 500)) {
    return "We couldn’t reserve these seats right now. Please try again.";
  }

  if (code === "HOLD_EXPIRED" || code === "HOLD_NOT_FOUND") {
    return "Your previous reservation attempt is no longer valid. Please select your seats again.";
  }

  return "We couldn’t reserve these seats. Please try again.";
}

function sameSeatSelection(first: string[], second: string[]): boolean {
  return (
    first.length === second.length &&
    first.every((eventSeatId, index) => eventSeatId === second[index])
  );
}

export function SeatSelectionPage({ seatMap }: SeatSelectionPageProps) {
  const router = useRouter();
  const authStatus = useAuthStore((s) => s.status);
  const [state, setState] = useState<SeatSelectionState>(() => createInitialSeatSelectionState());
  const [view, setView] = useState<"map" | "list">("map");
  const [signInOpen, setSignInOpen] = useState(false);
  const [continueBusy, setContinueBusy] = useState(false);

  // Prevent multiple hold requests from being started before React rerenders.
  const requestInFlightRef = useRef(false);

  // Prevent the same pending selection from being resumed twice,
  // including during React Strict Mode effect re-execution.
  const resumedRequestKeyRef = useRef<string | null>(null);

  const eventId = seatMap.event.id;
  const seatSelectionUrl = eventSeatsHref(seatMap.event.slug, eventId);

  // Build an index once instead of repeatedly searching every section.
  const seatIndex = useMemo(() => {
    const index = new Map<string, SeatLocation>();

    for (const section of seatMap.sections) {
      for (const seat of section.seats) {
        if (!seat.eventSeatId) continue;

        index.set(seat.eventSeatId, {
          seat,
          section: {
            id: section.id,
            name: section.name,
          },
        });
      }
    }

    return index;
  }, [seatMap.sections]);

  const selectedEventSeatIds = useMemo(
    () => new Set(state.cart.map((seat) => seat.eventSeatId)),
    [state.cart],
  );

  const snapshotLabel = useMemo(
    () =>
      new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        timeZone: seatMap.event.timeZone,
        timeZoneName: "short",
      }).format(new Date(seatMap.asOf)),
    [seatMap.asOf, seatMap.event.timeZone],
  );

  // --------------------------------------------------
  // Seat selection
  // --------------------------------------------------

  function onToggleSeat(seat: SeatDto, section: SeatLocation["section"]) {
    const cartSeat = toCartSeat(seatMap, seat, section);

    if (!cartSeat) {
      setState((current) => ({
        ...current,
        notice: "This seat is not available for purchase.",
      }));
      return;
    }

    setState((current) => toggleSeat(current, cartSeat).state);
  }

  // --------------------------------------------------
  // Hold creation
  // --------------------------------------------------

  const createHoldAndCheckout = useCallback(
    async (eventSeatIds: string[], requestKey: string): Promise<boolean> => {
      // Synchronous lock: state updates alone are not sufficient
      // to prevent two requests in the same render cycle.
      if (requestInFlightRef.current) {
        return false;
      }

      requestInFlightRef.current = true;

      setContinueBusy(true);

      setState((current) => ({
        ...current,
        notice: null,
      }));

      try {
        const hold = await createHold(eventId, eventSeatIds, requestKey);

        // The server has successfully created the hold.
        // Clear the pending selection before navigating.
        clearPendingSelection(eventId);

        router.push(checkoutHoldHref(hold.id));

        return true;
      } catch (error) {
        setState((current) => ({
          ...current,
          notice: holdErrorMessage(error),
        }));

        if (error instanceof FetchError) {
          const status = error.statusCode ?? error.status;

          if (status === 401) {
            setSignInOpen(true);
          }
        }

        return false;
      } finally {
        requestInFlightRef.current = false;
        setContinueBusy(false);
      }
    },
    [eventId, router],
  );

  // --------------------------------------------------
  // Continue to checkout
  // --------------------------------------------------

  async function onContinue() {
    if (requestInFlightRef.current) return;

    if (state.cart.length === 0) {
      setState((current) => ({
        ...current,
        notice: "Select at least one seat to continue.",
      }));
      return;
    }

    // Do not silently exclude unavailable seats.
    if (state.cart.some((seat) => seat.availability !== "available")) {
      setState((current) => ({
        ...current,
        notice: "Some selected seats are no longer available. Please review your selection.",
      }));
      return;
    }

    const eventSeatIds = state.cart.map((seat) => seat.eventSeatId);

    // Reuse the existing key when retrying the same selection.
    // A different selection gets a new idempotency key.
    const pending = readPendingSelection(eventId);

    const requestKey =
      pending && sameSeatSelection(pending.eventSeatIds, eventSeatIds)
        ? pending.requestKey
        : createRequestKey();

    writePendingSelection({
      eventId,
      eventSeatIds,
      createdAt: Date.now(),
      requestKey,
    });

    if (authStatus !== "authenticated") {
      setSignInOpen(true);
      return;
    }

    await createHoldAndCheckout(eventSeatIds, requestKey);
  }

  // --------------------------------------------------
  // Resume pending selection after authentication
  // --------------------------------------------------

  useEffect(() => {
    if (authStatus !== "authenticated") return;

    const pending = readPendingSelection(eventId);

    if (!pending) return;

    if (Date.now() - pending.createdAt > PENDING_SELECTION_TTL_MS) {
      clearPendingSelection(eventId);
      return;
    }

    const requestKey = pending.requestKey || createRequestKey();

    // Strict Mode may execute the effect more than once.
    // The request key identifies the same logical operation.
    if (resumedRequestKeyRef.current === requestKey) {
      return;
    }

    resumedRequestKeyRef.current = requestKey;

    // Persist a generated key if the stored pending selection
    // does not already have one.
    if (!pending.requestKey) {
      writePendingSelection({
        eventId,
        eventSeatIds: pending.eventSeatIds,
        createdAt: pending.createdAt,
        requestKey,
      });
    }

    // Restore after the effect returns, so it doesn't update state synchronously.
    // No cleanup cancels this: the ref above already prevents a second run.
    queueMicrotask(() => {
      if (readPendingSelection(eventId)?.requestKey !== requestKey) return;

      const restored: CartSeat[] = [];

      for (const eventSeatId of pending.eventSeatIds) {
        const found = seatIndex.get(eventSeatId);
        const cartSeat = found ? toCartSeat(seatMap, found.seat, found.section) : null;

        if (cartSeat?.availability === "available") restored.push(cartSeat);
      }

      const hasUnavailableSeats = restored.length !== pending.eventSeatIds.length;

      setState((current) => ({
        ...current,
        cart: restored,
        activeTab: "cart",
        notice: hasUnavailableSeats
          ? "One or more selected seats are no longer available. Please review your selection."
          : null,
      }));

      // Never create a partial hold after authentication.
      if (hasUnavailableSeats) {
        clearPendingSelection(eventId);
        return;
      }

      void createHoldAndCheckout(pending.eventSeatIds, requestKey);
    });
  }, [authStatus, createHoldAndCheckout, eventId, seatIndex, seatMap]);

  // --------------------------------------------------
  // Render
  // --------------------------------------------------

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
              onContinue={() => void onContinue()}
              continueBusy={continueBusy}
            />
          </div>
        </div>
      </div>

      <Dialog open={signInOpen} onOpenChange={setSignInOpen}>
        <DialogContent showCloseButton>
          <DialogHeader>
            <DialogTitle>Reserve these seats</DialogTitle>
            <DialogDescription>
              Sign in or create an account to reserve your selected seats.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button asChild variant="secondary">
              <Link href={signUpHref(seatSelectionUrl)}>Create account</Link>
            </Button>

            <Button asChild>
              <Link href={signInHref(seatSelectionUrl)}>Sign in</Link>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
