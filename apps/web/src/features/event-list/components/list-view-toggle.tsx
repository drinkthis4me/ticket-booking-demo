"use client";

import { LayoutGridIcon, Rows3Icon } from "lucide-react";
import { ToggleGroup, ToggleGroupItem } from "@ticket-booking/ui/components/toggle-group";

import { eventViewStore, useEventView, type EventView } from "../lib/event-view-store";

export function ListViewToggle() {
  const view = useEventView();

  return (
    <ToggleGroup
      type="single"
      value={view}
      variant="outline"
      size="sm"
      aria-label="Results view"
      onValueChange={(next) => {
        if (next === "list" || next === "cards") eventViewStore.setView(next as EventView);
      }}
    >
      <ToggleGroupItem value="list" aria-label="Rows view">
        <Rows3Icon />
        <span className="hidden sm:inline">Rows</span>
      </ToggleGroupItem>
      <ToggleGroupItem value="cards" aria-label="Cards view">
        <LayoutGridIcon />
        <span className="hidden sm:inline">Cards</span>
      </ToggleGroupItem>
    </ToggleGroup>
  );
}
