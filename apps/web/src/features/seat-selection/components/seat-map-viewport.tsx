import { useEffect, useMemo, useRef } from "react";
import * as d3 from "d3";
import type { SeatDto, SeatMapDto } from "@ticket-booking/types";
import { resolveSeatRenderMetrics } from "../lib/seat-render-metrics";
import { SeatMapSeat } from "./seat-map-seat";

interface SeatMapViewportProps {
  seatMap: SeatMapDto;
  selectedEventSeatIds: Set<string>;
  focusedPriceTierId: string | null;
  onToggleSeat: (seat: SeatDto, section: { id: string; name: string }) => void;
}

const MIN_ZOOM = 0.8;
const MAX_ZOOM = 5;

export function SeatMapViewport({
  seatMap,
  selectedEventSeatIds,
  focusedPriceTierId,
  onToggleSeat,
}: SeatMapViewportProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const gRef = useRef<SVGGElement | null>(null);
  const zoomRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const zoomLabelRef = useRef<HTMLSpanElement>(null);

  const { width, height } = seatMap.venue.map;
  const metrics = useMemo(() => resolveSeatRenderMetrics(seatMap), [seatMap]);

  if (!(width > 0 && height > 0)) {
    return (
      <div
        data-slot="seat-map-viewport"
        className="flex h-full min-h-0 items-center justify-center bg-white"
        style={{ overscrollBehavior: "contain" }}
      >
        <p className="text-center">Cannot render seat map. Invalid map dimensions.</p>
      </div>
    );
  }

  useEffect(() => {
    const svg = svgRef.current;
    const g = gRef.current;
    if (!svg || !g) return;

    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([MIN_ZOOM, MAX_ZOOM])
      .on("zoom", (event: d3.D3ZoomEvent<SVGSVGElement, unknown>) => {
        d3.select(g).attr("transform", event.transform.toString());

        if (zoomLabelRef.current) {
          zoomLabelRef.current.textContent = `${Math.round(event.transform.k * 100)}%`;
        }
      });

    zoomRef.current = zoom;
    const selection = d3.select(svg);
    selection.call(zoom);
    selection.call(zoom.transform, d3.zoomIdentity);

    return () => {
      selection.interrupt();
      selection.on(".zoom", null);
      zoomRef.current = null;
    };
  }, [height, width]);

  function zoomIn() {
    const svg = svgRef.current;
    const zoom = zoomRef.current;
    if (!svg || !zoom) return;
    d3.select(svg).interrupt().transition().duration(120).call(zoom.scaleBy, 1.2);
  }

  function zoomOut() {
    const svg = svgRef.current;
    const zoom = zoomRef.current;
    if (!svg || !zoom) return;
    d3.select(svg)
      .interrupt()
      .transition()
      .duration(120)
      .call(zoom.scaleBy, 1 / 1.2);
  }

  function zoomReset() {
    const svg = svgRef.current;
    const zoom = zoomRef.current;
    if (!svg || !zoom) return;
    d3.select(svg).interrupt().transition().duration(120).call(zoom.transform, d3.zoomIdentity);
  }

  return (
    <div
      data-slot="seat-map-viewport"
      className="flex h-full min-h-0 flex-col bg-white"
      style={{ overscrollBehavior: "contain" }}
    >
      <div className="border-ash flex items-center gap-2 border-b px-3 py-2">
        <button
          type="button"
          aria-label="Zoom out"
          className="border-brand-ink text-brand-ink h-10 w-10 border"
          onClick={zoomOut}
        >
          −
        </button>
        <span ref={zoomLabelRef} className="type-caption text-slate tabular w-14 text-center">
          100%
        </span>
        <button
          type="button"
          aria-label="Zoom in"
          className="border-brand-ink text-brand-ink h-10 w-10 border"
          onClick={zoomIn}
        >
          +
        </button>
        <button
          type="button"
          className="type-caption border-brand-ink text-brand-ink ml-2 h-10 border px-3"
          onClick={zoomReset}
        >
          Reset
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-hidden" style={{ overscrollBehavior: "none" }}>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${width} ${height}`}
          className="h-full w-full touch-none"
          aria-label="Interactive seat map"
        >
          <defs>
            <pattern
              id="seat-hold-hatch"
              patternUnits="userSpaceOnUse"
              width="4"
              height="4"
              patternTransform="rotate(45)"
            >
              <rect width="4" height="4" fill="var(--red-wash)" />
              <line x1="0" y1="0" x2="0" y2="4" stroke="var(--brand-red)" strokeWidth="1" />
            </pattern>
          </defs>
          <g ref={gRef}>
            <rect x={0} y={0} width={width} height={height} fill="var(--paper)" />

            {seatMap.venue.mapElements.map((element) => {
              if (element.rect) {
                return (
                  <g key={element.id}>
                    <rect
                      x={element.rect.x}
                      y={element.rect.y}
                      width={element.rect.width}
                      height={element.rect.height}
                      fill="var(--brand-ink)"
                    />
                    {element.name ? (
                      <text
                        x={element.rect.x + element.rect.width / 2}
                        y={element.rect.y + element.rect.height / 2}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fill="var(--paper)"
                        fontSize={12}
                        fontWeight={600}
                      >
                        {element.name}
                      </text>
                    ) : null}
                  </g>
                );
              }
              if (element.mapPath) {
                return (
                  <path
                    key={element.id}
                    d={element.mapPath}
                    fill={element.type === "OTHER" ? "none" : "var(--concrete)"}
                    stroke="var(--ash)"
                  />
                );
              }
              return null;
            })}

            {seatMap.sections.map((section) => (
              <g key={section.id}>
                {section.mapPath ? (
                  <path d={section.mapPath} fill="none" stroke="var(--ash)" strokeWidth={1} />
                ) : null}
                {section.labelPosition ? (
                  <text
                    x={section.labelPosition.x}
                    y={section.labelPosition.y}
                    textAnchor="middle"
                    fill="var(--brand-ink)"
                    fontSize={12}
                    fontWeight={600}
                  >
                    {section.name}
                  </text>
                ) : null}
                {section.seats.map((seat) => {
                  const selected = !!seat.eventSeatId && selectedEventSeatIds.has(seat.eventSeatId);
                  const highlighted =
                    focusedPriceTierId != null && seat.priceTierId === focusedPriceTierId;
                  const dimmed = focusedPriceTierId != null && !highlighted && !selected;
                  return (
                    <SeatMapSeat
                      key={seat.seatId}
                      seat={seat}
                      sectionName={section.name}
                      selected={selected}
                      highlighted={highlighted}
                      dimmed={dimmed}
                      metrics={metrics}
                      onToggle={() => {
                        if (!seat.eventSeatId || seat.availability !== "available") {
                          return;
                        }

                        onToggleSeat(seat, { id: section.id, name: section.name });
                      }}
                    />
                  );
                })}
              </g>
            ))}
          </g>
        </svg>
      </div>
    </div>
  );
}
