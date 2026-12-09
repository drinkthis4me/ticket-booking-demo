import "server-only";

import { INTERNAL_ERROR_CODE, seatMapSchema, type SeatMapDto } from "@ticket-booking/types";
import { FetchError } from "ofetch";

import { apiRequest } from "@/lib/api/http";

export type SeatMapResult =
  | { status: "ready"; data: SeatMapDto }
  | { status: "not_found" }
  | { status: "unavailable"; message: string }
  | { status: "error"; message: string };

function problemCode(err: FetchError): string | undefined {
  const data = err.response?._data as { code?: unknown } | undefined;
  return typeof data?.code === "string" ? data.code : undefined;
}

function unavailableMessage(code: string | undefined): string {
  switch (code) {
    case INTERNAL_ERROR_CODE.EVENT_CANCELLED:
      return "This event has been cancelled.";
    case INTERNAL_ERROR_CODE.SALES_NOT_STARTED:
      return "Ticket sales have not started yet.";
    case INTERNAL_ERROR_CODE.SALES_POSTPONED:
      return "This event has been postponed.";
    case INTERNAL_ERROR_CODE.SALES_ENDED:
      return "Ticket sales have ended.";
    case INTERNAL_ERROR_CODE.SEAT_MAP_NOT_CONFIGURED:
      return "Seat map is not available for this event yet.";
    case INTERNAL_ERROR_CODE.SERVICE_UNAVAILABLE:
      return "Seat availability is temporarily unavailable. Please try again.";
    default:
      return "Seat selection is not available right now.";
  }
}

/**
 * Loads the seat map snapshot for seat selection.
 * This is intentionally uncached: availability is live and the response includes asOf.
 */
export async function loadSeatMap(id: string): Promise<SeatMapResult> {
  try {
    const response = await apiRequest<SeatMapDto>(`/events/${id}/seat-map`, {
      cache: "no-store",
    });

    const parsed = seatMapSchema.safeParse(response);
    if (!parsed.success) {
      return { status: "error", message: "Unexpected return from server." };
    }

    return { status: "ready", data: parsed.data };
  } catch (err) {
    if (err instanceof FetchError) {
      const status = err.response?.status;
      const code = problemCode(err);

      if (status === 404 || code === INTERNAL_ERROR_CODE.EVENT_NOT_FOUND) {
        return { status: "not_found" };
      }

      if (status === 409 || status === 500 || status === 503) {
        return { status: "unavailable", message: unavailableMessage(code) };
      }
    }

    return { status: "error", message: "We couldn’t load the seat map." };
  }
}
