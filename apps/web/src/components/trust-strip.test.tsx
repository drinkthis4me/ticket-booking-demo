import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { TrustStrip, trustStatements } from "./trust-strip";

describe("TrustStrip", () => {
  it("renders the three exact trust statements in order", () => {
    render(<TrustStrip />);

    const items = screen.getAllByRole("listitem");

    expect(items).toHaveLength(3);
    items.forEach((item, index) => {
      expect(item.textContent).toBe(trustStatements[index]);
    });
  });

  it("uses a 1px Ash top rule and stacks on compact", () => {
    render(<TrustStrip />);

    expect(screen.getByRole("list").className).toContain("border-ash border-t");

    screen.getAllByRole("listitem").forEach((item) => {
      expect(item.className).toContain("col-span-4");
    });
  });
});
