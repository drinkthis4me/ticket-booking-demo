import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { routes } from "@/lib/routes";

import { Wordmark } from "./wordmark";

describe("Wordmark", () => {
  it("renders the two-tone lockup as one home link", () => {
    const { container } = render(<Wordmark />);

    const link = screen.getByRole("link", { name: "LiveTickets" });

    expect(link.getAttribute("href")).toBe(routes.home);
    expect(link.textContent).toBe("LiveTickets");
    expect(container.querySelector(".text-brand-ink")?.textContent).toBe("Live");
    expect(container.querySelector(".text-brand-red")?.textContent).toBe("Tickets");
  });

  it("adds no tagline, glyph, or hover underline", () => {
    const { container } = render(<Wordmark />);

    expect(container.querySelector("img, svg")).toBeNull();
    expect(screen.getByRole("link").className).toContain("no-underline");
  });

  it("switches both halves to paper on ink surfaces", () => {
    const { container } = render(<Wordmark inverse />);

    expect(container.querySelectorAll(".text-paper")).toHaveLength(2);
    expect(container.querySelector(".text-brand-red")).toBeNull();
  });
});
