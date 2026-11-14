import { describe, expect, expectTypeOf, it } from "vitest";
import { bookingStatusSchema, bookingSummarySchema } from "../src/index";
import type { BookingStatus, BookingSummary } from "../src/index";

describe("bookingStatusSchema", () => {
  it("accepts every supported status", () => {
    for (const status of ["pending", "confirmed", "cancelled"]) {
      expect(bookingStatusSchema.parse(status)).toBe(status);
    }
  });

  it("rejects unknown status values", () => {
    expect(bookingStatusSchema.safeParse("refunded").success).toBe(false);
    expect(bookingStatusSchema.safeParse("").success).toBe(false);
  });
});

describe("bookingSummarySchema", () => {
  it("parses a valid booking summary", () => {
    const summary = bookingSummarySchema.parse({
      id: "booking-1",
      eventName: "Sample Event",
      seats: 2,
    });

    expect(summary).toEqual({
      id: "booking-1",
      eventName: "Sample Event",
      seats: 2,
    });
  });

  it.each([
    ["empty id", { id: "", eventName: "Sample Event", seats: 2 }, "id"],
    ["empty event name", { id: "booking-1", eventName: "", seats: 2 }, "eventName"],
    ["zero seats", { id: "booking-1", eventName: "Sample Event", seats: 0 }, "seats"],
    ["negative seats", { id: "booking-1", eventName: "Sample Event", seats: -1 }, "seats"],
    ["fractional seats", { id: "booking-1", eventName: "Sample Event", seats: 1.5 }, "seats"],
  ])("rejects %s", (_name, input, field) => {
    const result = bookingSummarySchema.safeParse(input);

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.path.includes(field))).toBe(true);
    }
  });

  it("strips unknown properties from the parsed result", () => {
    const summary = bookingSummarySchema.parse({
      id: "booking-1",
      eventName: "Sample Event",
      seats: 2,
      status: "pending",
    });

    expect(summary).toEqual({
      id: "booking-1",
      eventName: "Sample Event",
      seats: 2,
    });
    expect("status" in summary).toBe(false);
  });

  it("infers types that match parsed values", () => {
    const summary = bookingSummarySchema.parse({
      id: "booking-1",
      eventName: "Sample Event",
      seats: 2,
    });
    const status = bookingStatusSchema.parse("confirmed");

    expectTypeOf(summary).toEqualTypeOf<BookingSummary>();
    expectTypeOf(status).toEqualTypeOf<BookingStatus>();
  });
});
