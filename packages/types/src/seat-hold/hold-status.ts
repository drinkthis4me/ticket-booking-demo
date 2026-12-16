import { ConstEnumSchema, ConstMap, ConstValue, createConstEnum } from "../utils/constant-value";

export const HOLD_STATUS = {
  PENDING: "PENDING",
  ACTIVE: "ACTIVE",
  CONSUMED: "CONSUMED",
  EXPIRED: "EXPIRED",
  RELEASED: "RELEASED",
  FAILED: "FAILED",
} as const;

export type HoldStatusMap = ConstMap<typeof HOLD_STATUS>;
export type HoldStatusDto = ConstValue<typeof HOLD_STATUS>;

export const holdStatusSchema: ConstEnumSchema<HoldStatusMap> = createConstEnum(HOLD_STATUS);
