import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { routes } from "@/lib/routes";

import NotFound, { metadata } from "./not-found";

const description =
  "The link may be out of date. Browse current events to find your next night out.";

describe("NotFound", () => {
  it("renders the 404 notice with the exact copy", () => {
    const { container } = render(<NotFound />);

    expect(container.querySelector('[data-slot="status-page"]')?.getAttribute("data-status")).toBe(
      "404",
    );
    expect(screen.getByRole("heading", { level: 1, name: "This page isn’t here." })).toBeTruthy();
    expect(screen.getByText(description)).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("offers browse and home links", () => {
    render(<NotFound />);

    const browse = screen.getByRole("link", { name: "Browse events" });

    expect(browse.getAttribute("href")).toBe(routes.events);

    const home = screen.getByRole("link", { name: "Go home" });

    expect(home.getAttribute("href")).toBe(routes.home);
    expect(home.className).toContain("underline");
    expect(home.className).toContain("type-small");
  });

  it("declares the not-found metadata title", () => {
    expect(metadata.title).toBe("Page not found | LiveTickets");
  });
});
