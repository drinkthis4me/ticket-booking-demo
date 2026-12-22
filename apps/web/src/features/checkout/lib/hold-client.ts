"use client";

import { holdDetailSchema, type HoldDetailDto } from "@ticket-booking/types";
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
