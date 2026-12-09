import { describe, expect, it } from "vitest";

import { makeSeat, makeSeatMap, makeSeatMapSection } from "@/test/fixtures/seat-map";

import {
  DEFAULT_HIT_SIZE,
  DEFAULT_SEAT_RADIUS,
  resolveSeatRenderMetrics,
} from "./seat-render-metrics";

describe("resolveSeatRenderMetrics", () => {
  it("returns default metrics when there are no seats", () => {
    const seatMap = makeSeatMap({
      sections: [makeSeatMapSection({ seats: [] })],
    });

    expect(resolveSeatRenderMetrics(seatMap)).toEqual({
      radius: DEFAULT_SEAT_RADIUS,
      hitSize: DEFAULT_HIT_SIZE,
    });
  });

  it("returns default metrics when there is only one seat", () => {
    const seatMap = makeSeatMap({
      sections: [makeSeatMapSection({ seats: [makeSeat({ x: 100, y: 100 })] })],
    });

    expect(resolveSeatRenderMetrics(seatMap)).toEqual({
      radius: DEFAULT_SEAT_RADIUS,
      hitSize: DEFAULT_HIT_SIZE,
    });
  });

  it("shrinks seats for a dense small map so they do not overlap (regression)", () => {
    // 292x318 map with 500 seats on a tight grid (~10-12 map-unit spacing).
    // Old fixed radius (10) would make diameter 20 > spacing, causing overlap.
    const cols = 25;
    const rows = 20;
    const spacingX = 11;
    const spacingY = 12;
    const seats = Array.from({ length: cols * rows }, (_, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      return makeSeat({
        seatId: `11111111-1111-4111-8111-${String(i + 1).padStart(12, "0")}`,
        eventSeatId: `22222222-2222-4222-8222-${String(i + 1).padStart(12, "0")}`,
        rowLabel: String.fromCharCode(65 + row),
        seatNumber: col + 1,
        x: 10 + col * spacingX,
        y: 10 + row * spacingY,
      });
    });

    const seatMap = makeSeatMap({
      venue: {
        id: "7a1f0c2e-9b3d-4e5f-8a6b-1c2d3e4f5a6b",
        name: "Small Venue",
        map: { width: 292, height: 318 },
        mapElements: [],
      },
      sections: [makeSeatMapSection({ seats })],
    });

    const metrics = resolveSeatRenderMetrics(seatMap);
    const spacing = Math.min(spacingX, spacingY);

    expect(metrics.radius).toBeLessThan(DEFAULT_SEAT_RADIUS);
    expect(metrics.radius * 2).toBeLessThanOrEqual(spacing);
    expect(metrics.hitSize).toBeGreaterThanOrEqual(metrics.radius * 2);
    expect(metrics.radius).toBeGreaterThan(0);
  });

  it("preserves default/max sizing for a sparse large map (old behavior)", () => {
    const seatMap = makeSeatMap({
      venue: {
        id: "7a1f0c2e-9b3d-4e5f-8a6b-1c2d3e4f5a6b",
        name: "Large Venue",
        map: { width: 1000, height: 800 },
        mapElements: [],
      },
      sections: [
        makeSeatMapSection({
          seats: [
            makeSeat({
              seatId: "11111111-1111-4111-8111-111111111111",
              eventSeatId: "22222222-2222-4222-8222-222222222222",
              x: 100,
              y: 100,
            }),
            makeSeat({
              seatId: "11111111-1111-4111-8111-111111111112",
              eventSeatId: "22222222-2222-4222-8222-222222222223",
              seatNumber: 2,
              x: 900,
              y: 700,
            }),
          ],
        }),
      ],
    });

    const metrics = resolveSeatRenderMetrics(seatMap);

    expect(metrics.radius).toBe(DEFAULT_SEAT_RADIUS);
    // Radius is clamped to the default max; hit size is derived from radius
    // (>= 2*radius) so the old default target size is not reduced.
    expect(metrics.hitSize).toBeGreaterThanOrEqual(DEFAULT_HIT_SIZE);
    expect(metrics.hitSize).toBeGreaterThanOrEqual(metrics.radius * 2);
  });

  it("returns sane metrics (positive radius, hit area covers the seat)", () => {
    const seatMap = makeSeatMap({
      sections: [
        makeSeatMapSection({
          seats: [
            makeSeat({ x: 10, y: 10 }),
            makeSeat({
              seatId: "11111111-1111-4111-8111-111111111112",
              eventSeatId: "22222222-2222-4222-8222-222222222223",
              seatNumber: 2,
              x: 25,
              y: 10,
            }),
            makeSeat({
              seatId: "11111111-1111-4111-8111-111111111113",
              eventSeatId: "22222222-2222-4222-8222-222222222224",
              seatNumber: 3,
              x: 40,
              y: 10,
            }),
          ],
        }),
      ],
    });

    const metrics = resolveSeatRenderMetrics(seatMap);

    expect(metrics.radius).toBeGreaterThan(0);
    expect(Number.isFinite(metrics.radius)).toBe(true);
    expect(metrics.hitSize).toBeGreaterThanOrEqual(metrics.radius * 2);
    expect(Number.isFinite(metrics.hitSize)).toBe(true);
  });
});
