import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { routes } from "@/lib/routes";
import { renderWithAuthStore } from "@/test/auth-store-test-utils";

import { SiteHeader } from "./site-header";

describe("SiteHeader", () => {
  it("renders one banner with the wordmark and primary navigation", () => {
    renderWithAuthStore(<SiteHeader />);

    expect(screen.getAllByRole("banner")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "LiveTickets" }).getAttribute("href")).toBe(
      routes.home,
    );

    const nav = screen.getByRole("navigation", { name: "Main" });

    expect(nav).toBeTruthy();
    expect(screen.getByRole("link", { name: "Events" }).getAttribute("href")).toBe(routes.events);
    expect(screen.getByRole("link", { name: "Venues" }).getAttribute("href")).toBe(routes.venues);
    expect(screen.getByRole("link", { name: "My tickets" }).getAttribute("href")).toBe(
      routes.tickets,
    );
    expect(screen.getByRole("link", { name: "Sign in" }).getAttribute("href")).toBe(routes.signIn);
  });

  it("does not render an inline search form or field", () => {
    const { container } = renderWithAuthStore(<SiteHeader />);

    expect(container.querySelector("search")).toBeNull();
    expect(container.querySelector("form")).toBeNull();
    expect(screen.queryByRole("searchbox")).toBeNull();
    expect(screen.queryByLabelText("Search events, artists, venues")).toBeNull();
  });

  it("keeps the compact menu and the dialog search launcher available", () => {
    renderWithAuthStore(<SiteHeader />);

    expect(screen.getByRole("button", { name: "Menu" })).toBeTruthy();

    const search = screen.getByRole("button", { name: "Search events" });

    expect(search.getAttribute("aria-haspopup")).toBe("dialog");
    expect(search.getAttribute("aria-expanded")).toBe("false");
  });

  it("stays sticky, opaque, and below a 1px rule", () => {
    const { container } = renderWithAuthStore(<SiteHeader />);
    const header = container.querySelector("header");

    expect(header?.className).toContain("sticky");
    expect(header?.className).toContain("bg-paper");
    expect(header?.className).toContain("border-b");
    expect(header?.className).toContain("h-14");
    expect(header?.className).toContain("md:h-16");
  });

  it("adds no H1 of its own", () => {
    renderWithAuthStore(<SiteHeader />);

    expect(screen.queryAllByRole("heading", { level: 1 })).toHaveLength(0);
  });
});
