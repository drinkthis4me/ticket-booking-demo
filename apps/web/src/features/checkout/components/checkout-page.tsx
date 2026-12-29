"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { HoldDetailDto } from "@ticket-booking/types";
import { FetchError } from "ofetch";
import { getProblemDetails } from "@/lib/api/problem";
import { checkoutHoldHref, checkoutSuccessHref, eventSeatsHref, signInHref } from "@/lib/routes";
import {
  Toast,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "@ticket-booking/ui/components/toast";

import { CheckoutCommitPanel } from "./checkout-commit-panel";
import { CheckoutHeader } from "./checkout-header";
import { CheckoutLedger } from "./checkout-ledger";
import { CheckoutStatus } from "./checkout-status";
import { getHold, purchaseHold, releaseHold } from "../lib/hold-client";
import { formatHoldCountdown, HOLD_ANNOUNCE_POINTS_MS, isHoldWarning } from "../lib/hold-timer";

interface CheckoutPageProps {
  initialHold: HoldDetailDto;
}

function isActiveHold(hold: HoldDetailDto) {
  return hold.status === "ACTIVE";
}

function statusMessage(hold: HoldDetailDto): {
  title: string;
  message: string;
  tone: "neutral" | "error";
} {
  switch (hold.status) {
    case "PENDING":
      return {
        title: "Reserving your seats",
        message: "We’re confirming your seat hold. This usually takes a moment.",
        tone: "neutral",
      };
    case "EXPIRED":
      return {
        title: "Hold expired",
        message: "Your hold expired. The seats went back on sale.",
        tone: "neutral",
      };
    case "RELEASED":
      return {
        title: "Reservation released",
        message: "This reservation was released. Your seats are back on sale.",
        tone: "neutral",
      };
    case "FAILED":
      return {
        title: "Hold failed",
        message: "We couldn’t hold these seats. Please return to seat selection and try again.",
        tone: "error",
      };
    case "CONSUMED":
      return {
        title: "Booking recorded",
        message: hold.bookingId
          ? `This hold has already been used for booking ${hold.bookingId}.`
          : "This hold has already been used for a booking.",
        tone: "neutral",
      };
    case "ACTIVE":
    default:
      return {
        title: "Seats held",
        message: "Your seats are held for checkout.",
        tone: "neutral",
      };
  }
}

export function CheckoutPage({ initialHold }: CheckoutPageProps) {
  const router = useRouter();
  const [hold, setHold] = useState(initialHold);
  const [cancelBusy, setCancelBusy] = useState(false);
  const [payBusy, setPayBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const holdSyncKey = `${hold.id}:${hold.status}:${hold.serverNow}:${hold.expiresAt}`;
  const [syncAnchor, setSyncAnchor] = useState<{
    key: string;
    loadedAtMs: number | null;
    nowMs: number | null;
  }>({
    key: holdSyncKey,
    loadedAtMs: null,
    nowMs: null,
  });

  const activeAnchor =
    syncAnchor.key === holdSyncKey
      ? syncAnchor
      : { key: holdSyncKey, loadedAtMs: null, nowMs: null };

  const announcedRef = useRef<Set<number>>(new Set());
  const [announcement, setAnnouncement] = useState("");

  const serverNowMs = useMemo(() => new Date(hold.serverNow).getTime(), [hold.serverNow]);
  const expiresAtMs = useMemo(() => new Date(hold.expiresAt).getTime(), [hold.expiresAt]);
  const totalMs = Math.max(0, expiresAtMs - serverNowMs);

  const remainingMs = useMemo(() => {
    if (!isActiveHold(hold)) return 0;

    const serverRemainingAtLoad = Math.max(0, expiresAtMs - serverNowMs);
    if (activeAnchor.loadedAtMs === null || activeAnchor.nowMs === null) {
      return serverRemainingAtLoad;
    }

    const elapsed = Math.max(0, activeAnchor.nowMs - activeAnchor.loadedAtMs);

    return Math.max(0, serverRemainingAtLoad - elapsed);
  }, [hold, expiresAtMs, serverNowMs, activeAnchor.loadedAtMs, activeAnchor.nowMs]);

  const expiredByTime = isActiveHold(hold) && remainingMs <= 0;
  const isActive = isActiveHold(hold) && !expiredByTime;
  const isExpired = hold.status === "EXPIRED" || expiredByTime;
  const countdown = formatHoldCountdown(remainingMs);
  const warning = isActive && isHoldWarning(remainingMs);

  useEffect(() => {
    announcedRef.current = new Set();

    if (!isActiveHold(hold)) return;

    const startMs = Date.now();

    const id = window.setInterval(() => {
      setSyncAnchor({
        key: holdSyncKey,
        loadedAtMs: startMs,
        nowMs: Date.now(),
      });
    }, 1000);

    return () => window.clearInterval(id);
  }, [hold, holdSyncKey]);

  useEffect(() => {
    if (!isActive) return;

    for (const point of HOLD_ANNOUNCE_POINTS_MS) {
      if (remainingMs <= point && remainingMs > point - 1500 && !announcedRef.current.has(point)) {
        announcedRef.current.add(point);
        const minutes = Math.floor(point / 60000);
        const seconds = Math.floor((point % 60000) / 1000);
        const label =
          minutes > 0
            ? `${minutes} minute${minutes === 1 ? "" : "s"} remaining`
            : `${seconds} seconds remaining`;
        setAnnouncement(label);
        break;
      }
    }
  }, [isActive, remainingMs]);

  useEffect(() => {
    if (hold.status !== "PENDING") return;
    let cancelled = false;
    let attempts = 0;

    const poll = async () => {
      attempts += 1;
      try {
        const next = await getHold(hold.id);

        if (cancelled) return;

        setHold(next);

        if (next.status !== "PENDING") return;
      } catch {
        if (cancelled) return;
      }
      if (!cancelled && attempts < 10) {
        window.setTimeout(poll, 1500);
      }
    };

    const timeout = window.setTimeout(poll, 1200);

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [hold.id, hold.status]);

  function backToSeats() {
    router.push(eventSeatsHref(hold.event.slug, hold.eventId));
  }

  async function handlePay() {
    if (payBusy || cancelBusy || !isActive) return;

    setPayBusy(true);
    setActionError(null);

    try {
      const result = await purchaseHold(hold.id);
      router.replace(checkoutSuccessHref(result.bookingId));
      return;
    } catch (error) {
      if (error instanceof FetchError) {
        const status = error.statusCode ?? error.status;
        const problem = getProblemDetails(error);

        if (status === 401) {
          router.push(signInHref(checkoutHoldHref(hold.id)));
          return;
        }

        if (status === 404) {
          router.push(eventSeatsHref(hold.event.slug, hold.eventId));
          return;
        }

        if (status === 409) {
          try {
            const latest = await getHold(hold.id);
            setHold(latest);
            if (latest.status === "CONSUMED" && latest.bookingId) {
              router.replace(checkoutSuccessHref(latest.bookingId));
              return;
            }
          } catch {
            // Fall through to generic message.
          }
          setActionError(
            problem?.detail ??
              "This hold can no longer be purchased. Refresh to see its current status.",
          );
          setPayBusy(false);
          return;
        }
      }

      setActionError("We couldn’t record your booking. Try again.");
    } finally {
      setPayBusy(false);
    }
  }

  async function cancelCheckout() {
    if (cancelBusy || payBusy || !isActive) return;

    setCancelBusy(true);
    setActionError(null);

    try {
      await releaseHold(hold.id);
      setToastMessage("Hold released. Your seats are back on sale.");
      router.push(eventSeatsHref(hold.event.slug, hold.eventId));
      return;
    } catch (error) {
      if (error instanceof FetchError) {
        const status = error.statusCode ?? error.status;
        const problem = getProblemDetails(error);
        if (status === 409) {
          try {
            const latest = await getHold(hold.id);
            setHold(latest);
            if (latest.status === "RELEASED") {
              router.push(eventSeatsHref(hold.event.slug, hold.eventId));
              return;
            }
          } catch {
            // Fall through to generic message.
          }
          setActionError(
            problem?.detail ??
              "This hold can no longer be released. Refresh to see its current status.",
          );
          setCancelBusy(false);
          return;
        }
        if (status === 404) {
          router.push(eventSeatsHref(hold.event.slug, hold.eventId));
          return;
        }
      }
      setActionError("We couldn’t release your seats. Try again.");
    } finally {
      setCancelBusy(false);
    }
  }

  const status = statusMessage(expiredByTime ? { ...hold, status: "EXPIRED" } : hold);
  const showReview = hold.status === "ACTIVE" || hold.status === "PENDING";

  return (
    <ToastProvider>
      <main className="bg-paper min-h-screen" data-slot="checkout-page">
        <div className="page-container py-6 md:py-8">
          <CheckoutHeader
            hold={hold}
            isActive={isActive}
            onStepOneClick={() => void cancelCheckout()}
            stepOneBusy={cancelBusy}
          />

          <div className="sr-only" aria-live="polite" aria-atomic="true">
            {announcement}
          </div>

          <div className="border-ash mt-4 border border-dashed px-4 py-3">
            <p className="type-caption text-slate">
              Demo checkout. No payment is taken. Pay records the booking and opens your ticket.
            </p>
          </div>

          {actionError && (
            <div className="mt-4">
              <CheckoutStatus
                title="Something went wrong"
                message={actionError}
                tone="error"
                actionLabel="Try again"
                onAction={() => setActionError(null)}
              />
            </div>
          )}

          {!isActive && hold.status !== "PENDING" && (
            <div className="mt-6 max-w-2xl">
              <CheckoutStatus
                title={status.title}
                message={status.message}
                tone={status.tone}
                actionLabel={hold.status === "CONSUMED" ? undefined : "Select seats again"}
                onAction={hold.status === "CONSUMED" ? undefined : backToSeats}
              />
            </div>
          )}

          {showReview && (
            <div className="mt-6 grid gap-6 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-7">
                <CheckoutLedger hold={hold} />
                {hold.status === "PENDING" && (
                  <div className="mt-6">
                    <CheckoutStatus title={status.title} message={status.message} />
                  </div>
                )}
              </div>

              <div className="lg:col-span-5">
                <CheckoutCommitPanel
                  hold={hold}
                  countdown={countdown}
                  remainingMs={remainingMs}
                  totalMs={totalMs}
                  isWarning={warning}
                  isActive={isActive}
                  isExpired={isExpired}
                  cancelBusy={cancelBusy}
                  payBusy={payBusy}
                  onPay={() => void handlePay()}
                  onCancel={() => void cancelCheckout()}
                  onSelectSeatsAgain={backToSeats}
                />
              </div>
            </div>
          )}
        </div>

        <Toast open={toastMessage !== null} onOpenChange={(open) => !open && setToastMessage(null)}>
          <ToastTitle>{toastMessage}</ToastTitle>
        </Toast>
        <ToastViewport />
      </main>
    </ToastProvider>
  );
}
