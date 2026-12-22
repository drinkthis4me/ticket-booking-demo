import { describe, expect, it } from "vitest";

import { formatHoldCountdown, isHoldWarning, remainingHoldMs } from "./hold-timer";

describe("hold-timer", () => {
  describe("remainingHoldMs", () => {
    it("calculates remaining time using server-now anchor and local elapsed time", () => {
      const expiresAt = "2026-12-21T10:10:00.000Z";
      const serverNow = "2026-12-21T10:00:00.000Z";
      const nowMs = Date.parse("2026-12-21T10:01:30.000Z");

      expect(remainingHoldMs(expiresAt, serverNow, nowMs)).toBe(8 * 60 * 1000 + 30 * 1000);
    });

    it("clamps expired holds to zero", () => {
      const expiresAt = "2026-12-21T10:10:00.000Z";
      const serverNow = "2026-12-21T10:00:00.000Z";
      const nowMs = Date.parse("2026-12-21T10:11:00.000Z");

      expect(remainingHoldMs(expiresAt, serverNow, nowMs)).toBe(0);
    });

    it("returns zero for invalid timestamps", () => {
      expect(remainingHoldMs("nope", "2026-12-21T10:00:00.000Z", 0)).toBe(0);
      expect(remainingHoldMs("2026-12-21T10:10:00.000Z", "nope", 0)).toBe(0);
    });
  });

  describe("formatHoldCountdown", () => {
    it("formats whole minutes as m:ss", () => {
      expect(formatHoldCountdown(5 * 60 * 1000)).toBe("5:00");
    });

    it("pads seconds and rounds up partial seconds", () => {
      expect(formatHoldCountdown(61_001)).toBe("1:02");
      expect(formatHoldCountdown(1_000)).toBe("0:01");
      expect(formatHoldCountdown(1)).toBe("0:01");
    });

    it("clamps negative values to zero", () => {
      expect(formatHoldCountdown(-500)).toBe("0:00");
    });
  });

  describe("isHoldWarning", () => {
    it("is true at or under two minutes remaining", () => {
      expect(isHoldWarning(2 * 60 * 1000)).toBe(true);
      expect(isHoldWarning(30_000)).toBe(true);
    });

    it("is false above two minutes or when expired", () => {
      expect(isHoldWarning(2 * 60 * 1000 + 1)).toBe(false);
      expect(isHoldWarning(0)).toBe(false);
      expect(isHoldWarning(-1)).toBe(false);
    });
  });
});
