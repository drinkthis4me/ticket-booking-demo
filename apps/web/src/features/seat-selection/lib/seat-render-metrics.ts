export const DEFAULT_SEAT_RADIUS = 10;
export const DEFAULT_HIT_SIZE = 12;

export interface SeatRenderMetrics {
  radius: number;
  hitSize: number;
}

interface SeatMapLike {
  venue: {
    map: {
      width: number;
      height: number;
    };
  };
  sections: Array<{
    seats: Array<{
      x: number;
      y: number;
    }>;
  }>;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function representativeSeatDistance(seatMap: SeatMapLike): number {
  const seats = seatMap.sections.flatMap((section) => section.seats);
  if (seats.length < 2) return Infinity;

  const nearestDistances: number[] = [];

  for (let i = 0; i < seats.length; i++) {
    let nearest = Infinity;
    const a = seats[i];
    if (!a) continue;

    for (let j = 0; j < seats.length; j++) {
      if (i === j) continue;
      const b = seats[j];
      if (!b) continue;
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d > 0 && d < nearest) nearest = d;
    }

    if (Number.isFinite(nearest)) nearestDistances.push(nearest);
  }

  if (nearestDistances.length === 0) return Infinity;

  nearestDistances.sort((a, b) => a - b);
  // Use a low percentile so a single tight pair doesn't shrink the whole map,
  // while still respecting dense layouts.
  const index = Math.min(nearestDistances.length - 1, Math.floor(nearestDistances.length * 0.1));

  return nearestDistances[index] ?? Infinity;
}

/**
 * Derives seat render sizes from actual map geometry.
 *
 * Uses nearest-seat spacing so dense/small maps (e.g. 292x318 with 500 seats)
 * get proportionally smaller seats instead of overlapping fixed-size circles.
 */
export function resolveSeatRenderMetrics(seatMap: SeatMapLike): SeatRenderMetrics {
  const spacing = representativeSeatDistance(seatMap);

  if (!Number.isFinite(spacing)) {
    return { radius: DEFAULT_SEAT_RADIUS, hitSize: DEFAULT_HIT_SIZE };
  }

  const radius = clamp(spacing * 0.38, 2, DEFAULT_SEAT_RADIUS);
  const minHit = Math.ceil(radius * 2);
  const idealHit = Math.ceil(radius * 2.2);
  const maxHit = Math.max(minHit, spacing - 0.5);
  const hitSize = clamp(idealHit, minHit, maxHit);

  return { radius, hitSize };
}
