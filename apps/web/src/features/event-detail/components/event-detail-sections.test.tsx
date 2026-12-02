import type { EventSectionDto } from "@ticket-booking/types";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { makeEventSection } from "@/test/fixtures/event-detail";

import { EventDetailSections } from "./event-detail-sections";

const noTicketActions = { reminderEnabled: false, waitlistEnabled: false };

const actionCases: Array<{
  availability: EventSectionDto["availability"];
  ticketing: typeof noTicketActions;
  label: string;
  disabled: boolean;
}> = [
  {
    availability: "available",
    ticketing: noTicketActions,
    label: "Select",
    disabled: false,
  },
  {
    availability: "low",
    ticketing: noTicketActions,
    label: "Select",
    disabled: false,
  },
  {
    availability: "sold_out",
    ticketing: { reminderEnabled: false, waitlistEnabled: true },
    label: "Join waitlist",
    disabled: false,
  },
  {
    availability: "sold_out",
    ticketing: noTicketActions,
    label: "Sold out",
    disabled: true,
  },
  {
    availability: "not_available",
    ticketing: { reminderEnabled: true, waitlistEnabled: false },
    label: "Set reminder",
    disabled: false,
  },
  {
    availability: "not_available",
    ticketing: noTicketActions,
    label: "Not available",
    disabled: true,
  },
  {
    availability: "temporarily_unavailable",
    ticketing: { reminderEnabled: true, waitlistEnabled: true },
    label: "Unavailable",
    disabled: true,
  },
];

function makeSections(count: number) {
  return Array.from({ length: count }, (_, index) =>
    makeEventSection(index, { name: `Section ${index + 1}` }),
  );
}

function renderSections(sections: EventSectionDto[], ticketing = noTicketActions) {
  return render(
    <EventDetailSections sections={sections} currencyCode="USD" ticketing={ticketing} />,
  );
}

function rows() {
  const section = document.querySelector('[data-slot="event-detail-sections"]');

  if (!(section instanceof HTMLElement)) {
    throw new Error("Missing sections region");
  }

  return Array.from(section.querySelectorAll<HTMLElement>("tbody tr"));
}

describe("EventDetailSections", () => {
  it("collapses more than eight rows and toggles all sections both ways", () => {
    renderSections(makeSections(10));

    expect(rows()).toHaveLength(8);

    fireEvent.click(screen.getByRole("button", { name: "View all sections" }));

    expect(rows()).toHaveLength(10);
    expect(screen.getByRole("button", { name: "Show fewer sections" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Show fewer sections" }));

    expect(rows()).toHaveLength(8);
    expect(screen.getByRole("button", { name: "View all sections" })).toBeTruthy();
  });

  it("does not render a toggle at or below eight rows", () => {
    renderSections(makeSections(8));

    expect(rows()).toHaveLength(8);
    expect(screen.queryByRole("button", { name: "View all sections" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Show fewer sections" })).toBeNull();
  });

  it("renders nothing when there are no sections", () => {
    const { container } = renderSections([]);

    expect(container.querySelector('[data-slot="event-detail-sections"]')).toBeNull();
  });

  it.each(actionCases)(
    "renders $availability action as $label with disabled=$disabled",
    ({ availability, ticketing, label, disabled }) => {
      renderSections([makeEventSection(0, { name: "Test section", availability })], ticketing);

      const row = rows()[0];

      if (!row) {
        throw new Error("Missing section row");
      }

      const button = within(row).getByRole("button", { name: label });

      expect((button as HTMLButtonElement).disabled).toBe(disabled);
    },
  );

  it("keeps action controls as small tertiary buttons in the desktop-only cell", () => {
    renderSections([makeEventSection(0)]);

    const row = rows()[0];

    if (!row) {
      throw new Error("Missing section row");
    }

    const button = within(row).getByRole("button", { name: "Select" });
    const cell = button.closest("td");

    expect(button.getAttribute("type")).toBe("button");
    expect(button.getAttribute("data-slot")).toBe("button");
    expect(button.getAttribute("data-variant")).toBe("tertiary");
    expect(button.getAttribute("data-size")).toBe("sm");
    expect(cell).toBeTruthy();
    expect(cell?.className).toContain("hidden");
    expect(cell?.className).toContain("md:table-cell");
  });
});
