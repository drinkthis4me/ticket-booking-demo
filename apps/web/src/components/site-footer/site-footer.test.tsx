import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { categoryHref, routes, venueHref } from "@/lib/routes";

import { SiteFooter } from "./site-footer";

describe("SiteFooter", () => {
  it("renders one contentinfo landmark on the ink surface", () => {
    const { container } = render(<SiteFooter />);
    const footer = screen.getByRole("contentinfo");

    expect(screen.getAllByRole("contentinfo")).toHaveLength(1);
    expect(footer.className ?? container.querySelector("footer")?.className).toContain(
      "bg-brand-ink",
    );
    expect(footer.className ?? container.querySelector("footer")?.className).toContain(
      "text-paper",
    );
  });

  it("renders all four group headings", () => {
    render(<SiteFooter />);

    ["Events", "Venues", "Support", "LiveTickets"].forEach((group) => {
      expect(screen.getByRole("heading", { name: group })).toBeTruthy();
    });
  });

  it("links every group to a route constant", () => {
    render(<SiteFooter />);

    expect(screen.getByRole("link", { name: "All events" }).getAttribute("href")).toBe(
      routes.browse,
    );
    expect(screen.getByRole("link", { name: "Concerts" }).getAttribute("href")).toBe(
      categoryHref("concerts"),
    );
    expect(screen.getByRole("link", { name: "All venues" }).getAttribute("href")).toBe(
      routes.venues,
    );
    expect(screen.getByRole("link", { name: "Meridian Theatre" }).getAttribute("href")).toBe(
      venueHref("meridian-theatre"),
    );
    expect(screen.getByRole("link", { name: "Accessibility" }).getAttribute("href")).toBe(
      routes.accessibility,
    );
    expect(screen.getByRole("link", { name: "About" }).getAttribute("href")).toBe(routes.about);
  });

  it("includes the newsletter field and the 12px Mist legal line", () => {
    render(<SiteFooter />);

    expect(screen.getByLabelText("Presale codes and on-sale dates")).toBeTruthy();

    const legal = screen.getByText("© 2026 LiveTickets. All rights reserved.");

    expect(legal.className).toContain("type-caption");
    expect(legal.className).toContain("text-mist");
  });

  it("adds no H1 and no nested landmarks", () => {
    const { container } = render(<SiteFooter />);

    expect(screen.queryAllByRole("heading", { level: 1 })).toHaveLength(0);
    expect(container.querySelector("footer nav")).toBeNull();
    expect(container.querySelector("nav nav")).toBeNull();
  });
});
