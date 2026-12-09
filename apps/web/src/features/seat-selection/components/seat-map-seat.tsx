/* oxlint-disable jsx-a11y/prefer-tag-over-role */

"use client";

import type { SeatDto } from "@ticket-booking/types";
import type { SeatRenderMetrics } from "../lib/seat-render-metrics";

type SeatVisualState = SeatDto["availability"] | "selected";

function getSeatColors(state: SeatVisualState, highlighted: boolean) {
  if (state === "selected") {
    return {
      fill: "var(--brand-ink)",
      stroke: "var(--brand-ink)",
    };
  }

  if (highlighted && state === "available") {
    return {
      fill: "var(--brand-red)",
      stroke: "var(--brand-red)",
    };
  }

  if (highlighted) {
    return {
      fill: "var(--red-wash)",
      stroke: "var(--brand-red)",
    };
  }

  switch (state) {
    case "available":
      return {
        fill: "var(--white)",
        stroke: "var(--brand-ink)",
      };

    case "held":
      return {
        fill: "url(#seat-hold-hatch)",
        stroke: "var(--ash)",
      };

    case "sold":
    case "not_for_sale":
    default:
      return {
        fill: "var(--concrete)",
        stroke: "var(--ash)",
      };
  }
}

interface SeatMapSeatProps {
  seat: SeatDto;
  sectionName: string;
  selected: boolean;
  highlighted: boolean;
  dimmed: boolean;
  metrics: SeatRenderMetrics;
  onToggle: () => void;
}

function isSelectable(seat: SeatDto, selected: boolean) {
  if (selected) return true;
  return seat.availability === "available" && !!seat.eventSeatId;
}

export function SeatMapSeat({
  seat,
  sectionName,
  selected,
  highlighted,
  dimmed,
  metrics,
  onToggle,
}: SeatMapSeatProps) {
  const selectable = isSelectable(seat, selected);
  const visualState = selected ? "selected" : seat.availability;
  const { fill, stroke } = getSeatColors(visualState, highlighted);
  const { radius, hitSize } = metrics;

  const hitOffset = -hitSize / 2;
  const statusLabel = selected ? "selected" : seat.availability.replace("_", " ");

  const accessibleName = [
    sectionName,
    `row ${seat.rowLabel}`,
    `seat ${seat.seatNumber}`,
    statusLabel,
    ...(seat.seatType === "ACCESSIBLE" ? ["accessible"] : []),
  ].join(", ");

  const checkmarkScale = radius / 10;
  const checkmarkPath = [
    `M ${(-3.5 * checkmarkScale).toFixed(2)} ${(0.5 * checkmarkScale).toFixed(2)}`,
    `L ${(-0.5 * checkmarkScale).toFixed(2)} ${(3.5 * checkmarkScale).toFixed(2)}`,
    `L ${(4 * checkmarkScale).toFixed(2)} ${(-3 * checkmarkScale).toFixed(2)}`,
  ].join(" ");

  return (
    <g
      data-slot="seat-map-seat"
      data-availability={visualState}
      data-highlighted={highlighted ? "true" : undefined}
      transform={`translate(${seat.x} ${seat.y})`}
      opacity={dimmed ? 0.35 : 1}
    >
      <circle
        cx={0}
        cy={0}
        r={radius}
        fill={fill}
        stroke={stroke}
        strokeWidth={highlighted && !selected ? 1.5 : 1}
        pointerEvents="none"
      />

      {visualState === "not_for_sale" && (
        <path
          d={`M-${radius} ${radius} L${radius} -${radius}`}
          stroke="var(--slate)"
          strokeWidth={Math.max(0.75, radius * 0.1)}
          pointerEvents="none"
        />
      )}

      {selected && (
        <path
          d={checkmarkPath}
          fill="none"
          stroke="var(--paper)"
          strokeWidth={Math.max(1, radius * 0.15)}
          strokeLinecap="round"
          strokeLinejoin="round"
          pointerEvents="none"
        />
      )}

      {seat.seatType === "ACCESSIBLE" && !selected && (
        <circle
          cx={0}
          cy={0}
          r={Math.max(1, radius * 0.3)}
          fill="none"
          stroke="var(--brand-ink)"
          strokeWidth={Math.max(0.75, radius * 0.1)}
        />
      )}

      <rect
        x={hitOffset}
        y={hitOffset}
        width={hitSize}
        height={hitSize}
        fill="transparent"
        tabIndex={selectable ? 0 : -1}
        role="button"
        aria-label={accessibleName}
        aria-pressed={selected}
        aria-disabled={!selectable}
        className="focus-visible:stroke-brand-ink focus-visible:stroke-3 focus-visible:outline-0"
        style={{ cursor: selectable ? "pointer" : "default" }}
        pointerEvents="all"
        onClick={() => {
          if (selectable) onToggle();
        }}
        onKeyDown={(e) => {
          if (!selectable) return;

          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onToggle();
          }
        }}
      />
    </g>
  );
}
