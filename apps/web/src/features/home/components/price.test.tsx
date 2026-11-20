import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Price } from "./price";

describe("Price", () => {
  it("prints a whole-dollar amount without cents", () => {
    render(<Price amountMinor={6400} />);

    expect(screen.getByText("$64")).toBeTruthy();
    expect(screen.queryByText("From")).toBeNull();
    expect(screen.queryByText("incl. fees")).toBeNull();
  });

  it("adds the From label and fee note when asked", () => {
    render(<Price amountMinor={6400} showFrom showNote />);

    expect(screen.getByText("From")).toBeTruthy();
    expect(screen.getByText("$64")).toBeTruthy();
    expect(screen.getByText("incl. fees")).toBeTruthy();
  });

  it("keeps cents when the amount is not a whole dollar", () => {
    render(<Price amountMinor={12850} />);

    expect(screen.getByText("$128.50")).toBeTruthy();
  });

  it("right-aligns its columns", () => {
    const { container } = render(<Price amountMinor={6400} />);

    expect(container.firstElementChild?.className).toContain("items-end");
    expect(container.firstElementChild?.className).toContain("tabular");
  });
});
