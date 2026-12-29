"use client";

import {
  holdDetailSchema,
  purchaseResponseSchema,
  type HoldDetailDto,
} from "@ticket-booking/types";
import { clientApiRequest } from "@/lib/api/client-http";

export async function createHold(eventId: string, eventSeatIds: string[], requestKey: string) {
  const data = await clientApiRequest<HoldDetailDto>(`/events/${eventId}/holds`, {
    method: "POST",
    body: { eventSeatIds, requestKey },
  });
  return holdDetailSchema.parse(data);
}

export async function getHold(holdId: string) {
  const data = await clientApiRequest<HoldDetailDto>(`/holds/${holdId}`, {
    method: "GET",
  });
  return holdDetailSchema.parse(data);
}

export async function releaseHold(holdId: string) {
  await clientApiRequest(`/holds/${holdId}`, {
    method: "DELETE",
  });
}

export async function purchaseHold(holdId: string) {
  const data = await clientApiRequest(`/holds/${holdId}/purchase`, {
    method: "POST",
  });
  return purchaseResponseSchema.parse(data);
}
