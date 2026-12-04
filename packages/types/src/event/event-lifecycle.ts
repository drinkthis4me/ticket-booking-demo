import { createConstEnum } from "../utils/constant-value";
import type { ConstEnumSchema, ConstMap, ConstValue } from "../utils/constant-value";

export const EVENT_LIFECYCLE = {
  upcoming: "upcoming",
  ongoing: "ongoing",
  ended: "ended",
  cancelled: "cancelled",
  postponed: "postponed",
} as const;

export type EventLifecycleMap = ConstMap<typeof EVENT_LIFECYCLE>;
export type EventLifecycleDto = ConstValue<typeof EVENT_LIFECYCLE>;

export const eventLifecycleSchema: ConstEnumSchema<EventLifecycleMap> =
  createConstEnum(EVENT_LIFECYCLE).describe("Event lifecycle");
