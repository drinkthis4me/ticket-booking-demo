const items = [
  { label: "Available", swatch: "bg-white border border-brand-ink" },
  { label: "Selected", swatch: "bg-brand-ink border border-brand-ink" },
  { label: "On hold", swatch: "bg-red-wash border border-ash" },
  { label: "Sold", swatch: "bg-concrete border border-ash" },
  { label: "Accessible", swatch: "bg-white border border-brand-ink", mark: "circle" as const },
];

export function SeatMapLegend() {
  return (
    <div
      data-slot="seat-map-legend"
      className="flex flex-wrap gap-x-4 gap-y-2"
      aria-label="Seat legend"
    >
      {items.map((item) => (
        <span key={item.label} className="inline-flex items-center gap-2">
          <span aria-hidden="true" className={`relative h-4 w-4 rounded-full ${item.swatch}`}>
            {"mark" in item && item.mark === "circle" ? (
              <span className="border-brand-ink absolute inset-0 m-auto h-1.5 w-1.5 rounded-full border" />
            ) : null}
          </span>
          <span className="type-caption text-slate">{item.label}</span>
        </span>
      ))}
    </div>
  );
}
