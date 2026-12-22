import { afterEach, describe, expect, it, vi } from "vitest";

import {
  clearPendingSelection,
  createRequestKey,
  pendingSelectionKey,
  readPendingSelection,
  writePendingSelection,
} from "./pending-selection";

const eventId = "11111111-1111-4111-8111-111111111111";

const validSelection = {
  eventId,
  eventSeatIds: ["22222222-2222-4222-8222-222222222222"],
  createdAt: 1_735_689_600_000,
  requestKey: "req-1",
};

describe("pending-selection", () => {
  afterEach(() => {
    window.sessionStorage.clear();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("builds a stable per-event storage key", () => {
    expect(pendingSelectionKey(eventId)).toBe(`pending-seat-selection:${eventId}`);
  });

  it("writes and reads a valid pending selection", () => {
    writePendingSelection(validSelection);

    expect(readPendingSelection(eventId)).toEqual(validSelection);
    expect(window.sessionStorage.getItem(pendingSelectionKey(eventId))).toContain(
      '"requestKey":"req-1"',
    );
  });

  it("clears a pending selection", () => {
    writePendingSelection(validSelection);

    clearPendingSelection(eventId);

    expect(readPendingSelection(eventId)).toBeNull();
    expect(window.sessionStorage.getItem(pendingSelectionKey(eventId))).toBeNull();
  });

  it("returns null when nothing is stored", () => {
    expect(readPendingSelection(eventId)).toBeNull();
  });

  it("returns null for malformed JSON", () => {
    window.sessionStorage.setItem(pendingSelectionKey(eventId), "{not-json");

    expect(readPendingSelection(eventId)).toBeNull();
  });

  it("returns null for invalid payload shapes", () => {
    const cases: unknown[] = [
      null,
      "string",
      { ...validSelection, eventId: "other-event" },
      { ...validSelection, eventSeatIds: [] },
      { ...validSelection, eventSeatIds: ["ok", ""] },
      { ...validSelection, eventSeatIds: "seat-1" },
      { ...validSelection, createdAt: "now" },
      { ...validSelection, createdAt: Number.NaN },
      { ...validSelection, requestKey: "" },
      { ...validSelection, requestKey: 42 },
    ];

    for (const value of cases) {
      window.sessionStorage.setItem(pendingSelectionKey(eventId), JSON.stringify(value));
      expect(readPendingSelection(eventId)).toBeNull();
    }
  });

  it("uses crypto.randomUUID when available", () => {
    vi.stubGlobal("crypto", { randomUUID: vi.fn(() => "uuid-123") });

    expect(createRequestKey()).toBe("uuid-123");
  });

  it("falls back when crypto.randomUUID is unavailable", () => {
    vi.stubGlobal("crypto", undefined);
    vi.spyOn(Date, "now").mockReturnValue(1_700_000_000_000);
    vi.spyOn(Math, "random").mockReturnValue(0.123456789);

    const key = createRequestKey();

    expect(key).toMatch(/^hold_1700000000000_[0-9a-f.]+$/);
  });
});
