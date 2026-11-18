import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AvailabilityLabel } from "./availability-label";

describe("AvailabilityLabel", () => {
  it("renders low availability in Signal text", () => {
    render(<AvailabilityLabel availability="low" />);

    const label = screen.getByText("Low availability");

    expect(label.getAttribute("data-variant")).toBe("low");
    expect(label.className).toContain("text-signal");
  });

  it("renders sold out in Slate, not red", () => {
    render(<AvailabilityLabel availability="sold-out" />);

    const label = screen.getByText("Sold out");

    expect(label.getAttribute("data-variant")).toBe("sold-out");
    expect(label.className).toContain("text-slate");
    expect(label.className).not.toContain("text-signal");
  });

  it("renders nothing when the source has no availability", () => {
    const { container } = render(<AvailabilityLabel />);

    expect(container.textContent).toBe("");
  });
});
