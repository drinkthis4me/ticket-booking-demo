"use client";

import { useEffect, useMemo, useRef, useState, useCallback } from "react";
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

function findSeat(
  seatMap: SeatMapDto,
  eventSeatId: string,
): { seat: SeatDto; section: { id: string; name: string } } | null {
  for (const section of seatMap.sections) {
    for (const seat of section.seats) {
      if (seat.eventSeatId === eventSeatId) {
        return { seat, section: { id: section.id, name: section.name } };
      }
    }
  }
  return null;
}

function toCartSeat(
  seatMap: SeatMapDto,
  seat: SeatDto,
  section: { id: string; name: string },
): CartSeat | null {
  const tier = seat.priceTierId
    ? seatMap.priceTiers.find((item) => item.id === seat.priceTierId)
    : undefined;
  if (!seat.eventSeatId || !tier) return null;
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

function holdErrorMessage(error: unknown) {
  if (!(error instanceof FetchError)) {
    return "We couldn’t reserve these seats. Check your connection and try again.";
  }
  const status = error.statusCode ?? error.status;
  const problem = getProblemDetails(error);
  const code = problem?.code;

  if (status === 401) return "Sign in to reserve your selected seats.";
  if (code === "SEAT_NOT_AVAILABLE" || status === 409) {
    return "One or more selected seats are no longer available. Please review your selection.";
  }
  if (code === "SALES_NOT_AVAILABLE") {
    return "Ticket sales aren’t available for this event right now.";
  }
  if (code === "HOLD_SERVICE_UNAVAILABLE" || (status !== undefined && status >= 500)) {
    return "We couldn’t reserve these seats right now. Please try again.";
  }
  return problem?.detail ?? "We couldn’t reserve these seats. Please try again.";
}

export function SeatSelectionPage({ seatMap }: SeatSelectionPageProps) {
  const router = useRouter();
  const authStatus = useAuthStore((s) => s.status);
  const [state, setState] = useState<SeatSelectionState>(() => createInitialSeatSelectionState());
  const [view, setView] = useState<"map" | "list">("map");
  const [signInOpen, setSignInOpen] = useState(false);
  const [continueBusy, setContinueBusy] = useState(false);
  const resumedRef = useRef(false);

  const eventId = seatMap.event.id;
  const seatSelectionUrl = eventSeatsHref(seatMap.event.slug, seatMap.event.id);

  const selectedEventSeatIds = useMemo(
    () => new Set(state.cart.map((seat) => seat.eventSeatId)),
    [state.cart],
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

  const createHoldAndCheckout = useCallback(
    async (eventSeatIds: string[], requestKey: string, isCancelled?: () => boolean) => {
      setContinueBusy(true);
      setState((current) => ({ ...current, notice: null }));

      try {
        const hold = await createHold(eventId, eventSeatIds, requestKey);
        clearPendingSelection(eventId);

        if (!isCancelled?.()) {
          router.push(checkoutHoldHref(hold.id));
        }
      } catch (error) {
        if (isCancelled?.()) return;

        // Keep pending selection so the user can retry after reviewing.
        setState((current) => ({
          ...current,
          notice: holdErrorMessage(error),
        }));

        if (error instanceof FetchError) {
          const status = error.statusCode ?? error.status;
          const code = getProblemDetails(error)?.code;
          if (status === 401) {
            setSignInOpen(true);
          }
          if (
            code === "SEAT_NOT_AVAILABLE" ||
            (status === 409 && code !== "IDEMPOTENCY_KEY_REUSED")
          ) {
            // Leave cart as-is; the user can remove unavailable seats.
            // If the API doesn't return seat IDs, the message asks them to review.
          }
        }
      } finally {
        if (!isCancelled?.()) {
          setContinueBusy(false);
        }
      }
    },
    [eventId, router],
  );

  async function onContinue() {
    if (continueBusy) return;

    const eventSeatIds = state.cart
      .filter((seat) => seat.availability === "available")
      .map((seat) => seat.eventSeatId);

    if (eventSeatIds.length === 0) {
      setState((current) => ({ ...current, notice: "Select an available seat to continue." }));
      return;
    }

    const requestKey = createRequestKey();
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

  useEffect(() => {
    if (authStatus !== "authenticated" || resumedRef.current) return;

    const pending = readPendingSelection(eventId);
    if (!pending) return;

    resumedRef.current = true;
    let cancelled = false;

    async function resumeSelection() {
      await Promise.resolve();

      if (cancelled) return;
      if (!pending) return;

      const restored: CartSeat[] = [];
      const unavailableIds: string[] = [];

      for (const eventSeatId of pending.eventSeatIds) {
        const found = findSeat(seatMap, eventSeatId);
        if (!found) {
          unavailableIds.push(eventSeatId);
          continue;
        }
        const cartSeat = toCartSeat(seatMap, found.seat, found.section);
        if (!cartSeat || found.seat.availability !== "available") {
          unavailableIds.push(eventSeatId);
          if (cartSeat) restored.push({ ...cartSeat, availability: "sold" as const });
          continue;
        }
        restored.push(cartSeat);
      }

      if (restored.length === 0) {
        clearPendingSelection(eventId);
        setState((current) => ({
          ...current,
          notice:
            "One or more selected seats are no longer available. Please review your selection.",
        }));
        return;
      }

      setState((current) => ({
        ...current,
        cart: restored,
        activeTab: "cart",
        notice:
          unavailableIds.length > 0
            ? "One or more selected seats are no longer available. Please review your selection."
            : null,
      }));

      if (unavailableIds.length > 0) {
        clearPendingSelection(eventId);
        return;
      }

      await createHoldAndCheckout(
        restored.map((seat) => seat.eventSeatId),
        pending.requestKey || createRequestKey(),
        () => cancelled,
      );
    }

    void resumeSelection();

    return () => {
      cancelled = true;
    };
  }, [authStatus, createHoldAndCheckout, eventId, seatMap]);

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
