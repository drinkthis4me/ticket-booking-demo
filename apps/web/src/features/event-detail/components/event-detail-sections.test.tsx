import type { SectionInventoryDto } from "@ticket-booking/types";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { makeEventSection } from "@/test/fixtures/event-detail";

import { EventDetailSections } from "./event-detail-sections";

const actionCases: Array<{
  availability: SectionInventoryDto["availability"];
  label: string;
  disabled: boolean;
}> = [
  { availability: "available", label: "Select", disabled: false },
  { availability: "low", label: "Select", disabled: false },
  { availability: "sold_out", label: "Sold out", disabled: true },
  { availability: "not_available", label: "Not available", disabled: true },
  { availability: "temporarily_unavailable", label: "Unavailable", disabled: true },
];

function makeSections(count: number) {
  return Array.from({ length: count }, (_, index) =>
    makeEventSection(index, { name: `Section ${index + 1}` }),
  );
}

function renderSections(sections: SectionInventoryDto[]) {
  return render(<EventDetailSections sections={sections} currencyCode="USD" />);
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
    ({ availability, label, disabled }) => {
      renderSections([makeEventSection(0, { name: "Test section", availability })]);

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

  it("renders section and map actions as seat-selection links when seatsHref is provided", () => {
    render(
      <EventDetailSections
        sections={[
          makeEventSection(0, { name: "Floor", availability: "available" }),
          makeEventSection(1, { name: "Balcony", availability: "sold_out" }),
        ]}
        currencyCode="USD"
        seatsHref="/events/mira-sol-night-bloom-tour-3f3a9a1e-6c2d-4f8b-9a12-7d5e0b2c4f60/seats"
      />,
    );

    const sectionRows = rows();
    const floorRow = sectionRows[0];
    const balconyRow = sectionRows[1];
    if (!floorRow || !balconyRow) throw new Error("Missing section row");

    expect(within(floorRow).getByRole("link", { name: "Select" }).getAttribute("href")).toBe(
      "/events/mira-sol-night-bloom-tour-3f3a9a1e-6c2d-4f8b-9a12-7d5e0b2c4f60/seats",
    );
    expect(
      (within(balconyRow).getByRole("button", { name: "Sold out" }) as HTMLButtonElement).disabled,
    ).toBe(true);

    expect(screen.getByRole("link", { name: "View map" }).getAttribute("href")).toBe(
      "/events/mira-sol-night-bloom-tour-3f3a9a1e-6c2d-4f8b-9a12-7d5e0b2c4f60/seats",
    );
  });
});
