import "server-only";

import { holdDetailSchema, type HoldDetailDto } from "@ticket-booking/types";
import { FetchError } from "ofetch";
import { serverApiRequest } from "@/lib/api/server-http";

export type LoadHoldResult =
  | { status: "ready"; hold: HoldDetailDto }
  | { status: "not_found" }
  | { status: "unavailable"; message: string };

export async function loadHold(holdId: string): Promise<LoadHoldResult> {
  try {
    const data = await serverApiRequest<HoldDetailDto>(`/holds/${holdId}`, {
      method: "GET",
    });
    const hold = holdDetailSchema.parse(data);
    return { status: "ready", hold };
  } catch (error) {
    if (error instanceof FetchError) {
      const status = error.statusCode ?? error.status;
      if (status === 404) return { status: "not_found" };
      if (status === 401 || status === 403) return { status: "not_found" };
    }
    return {
      status: "unavailable",
      message: "We couldn’t load this checkout. Try again.",
    };
  }
}
