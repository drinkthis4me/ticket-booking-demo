import { z } from "zod";

export const EVENT_LIFECYCLE = {
  upcoming: "upcoming",
  ongoing: "ongoing",
  ended: "ended",
  cancelled: "cancelled",
  postponed: "postponed",
} as const;

export type EventLifecycleDto = (typeof EVENT_LIFECYCLE)[keyof typeof EVENT_LIFECYCLE];

export const eventLifecycleSchema: z.ZodEnum<Record<EventLifecycleDto, EventLifecycleDto>> = z
  .enum(Object.values(EVENT_LIFECYCLE))
  .describe("Event lifecycle");
