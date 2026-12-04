import type { EventLifecycleDto } from "@ticket-booking/types";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EventLifeCycleLabel } from "./availability-label";

const variants: Array<{
  lifecycle: EventLifecycleDto;
  text: string;
  color: string;
}> = [
  { lifecycle: "upcoming", text: "upcoming", color: "text-brand-ink" },
  { lifecycle: "ongoing", text: "ongoing", color: "text-brand-ink" },
  { lifecycle: "ended", text: "ended", color: "text-slate" },
  { lifecycle: "cancelled", text: "cancelled", color: "text-slate" },
  { lifecycle: "postponed", text: "postponed", color: "text-slate" },
];

describe("EventLifeCycleLabel", () => {
  it.each(variants)(
    "renders $lifecycle as a capitalized lifecycle label in $color",
    ({ lifecycle, text, color }) => {
      render(<EventLifeCycleLabel eventLifecycle={lifecycle} />);

      const label = screen.getByText(text);

      expect(label.tagName.toLowerCase()).toBe("span");
      expect(label.className).toContain("capitalize");
      expect(label.parentElement?.getAttribute("data-slot")).toBe("status-label");
      expect(label.parentElement?.getAttribute("data-variant")).toBe(lifecycle);
      expect(label.parentElement?.className).toContain("type-caption");
      expect(label.parentElement?.className).toContain(color);
    },
  );

  it("renders nothing when eventLifecycle is undefined", () => {
    const { container } = render(<EventLifeCycleLabel />);

    expect(container.textContent).toBe("");
    expect(container.querySelector('[data-slot="status-label"]')).toBeNull();
  });
});
