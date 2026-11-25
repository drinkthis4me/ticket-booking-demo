import type { EventSummaryDto } from "@ticket-booking/types";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { featuredEvent } from "@/test/fixtures/catalog";

import { Price } from "./price";

function ticketing(overrides: Partial<EventSummaryDto["ticketing"]> = {}) {
  return { ...featuredEvent.ticketing, ...overrides };
}

describe("Price", () => {
  it("prints a whole-dollar amount from the DTO without cents", () => {
    const { container } = render(<Price ticketing={ticketing({ startingPriceMinor: 6400 })} />);

    expect(screen.getByText("$64")).toBeTruthy();
    expect(container.textContent).not.toContain("From");
    expect(container.textContent).not.toContain("incl. fees");
  });

  it("adds the From label and fee note when asked", () => {
    render(<Price ticketing={ticketing({ startingPriceMinor: 6400 })} showFrom showNote />);

    expect(screen.getByText("From")).toBeTruthy();
    expect(screen.getByText("$64")).toBeTruthy();
    expect(screen.getByText("incl. fees")).toBeTruthy();
  });

  it("keeps cents when the DTO amount is not a whole dollar", () => {
    render(<Price ticketing={ticketing({ startingPriceMinor: 12850 })} />);

    expect(screen.getByText("$128.50")).toBeTruthy();
  });

  it("formats with the DTO currency code", () => {
    render(<Price ticketing={ticketing({ startingPriceMinor: 4250, currencyCode: "EUR" })} />);

    expect(screen.getByText("€42.50")).toBeTruthy();
  });

  it("renders TWD amounts in whole dollars, not cents", () => {
    render(<Price ticketing={ticketing({ startingPriceMinor: 4500, currencyCode: "TWD" })} />);

    expect(screen.getByText("NT$4,500")).toBeTruthy();
    expect(screen.queryByText("NT$45")).toBeNull();
    expect(screen.queryByText("NT$45.00")).toBeNull();
  });

  it("renders nothing when the DTO has no starting price", () => {
    const { container } = render(
      <Price ticketing={ticketing({ startingPriceMinor: undefined })} showFrom showNote />,
    );

    expect(container.firstElementChild).toBeNull();
    expect(container.textContent).toBe("");
    expect(screen.queryByText("From")).toBeNull();
    expect(screen.queryByText("incl. fees")).toBeNull();
  });

  it("right-aligns its columns", () => {
    const { container } = render(<Price ticketing={ticketing({ startingPriceMinor: 6400 })} />);

    expect(container.firstElementChild?.className).toContain("items-end");
    expect(container.firstElementChild?.className).toContain("tabular");
    expect(container.firstElementChild?.className).toContain("text-right");
  });
});
