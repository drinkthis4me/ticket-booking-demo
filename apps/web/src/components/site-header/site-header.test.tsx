import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { routes, searchHref } from "@/lib/routes";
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
    expect(screen.getByRole("link", { name: "Events" }).getAttribute("href")).toBe(routes.browse);
    expect(screen.getByRole("link", { name: "Venues" }).getAttribute("href")).toBe(routes.venues);
    expect(screen.getByRole("link", { name: "My tickets" }).getAttribute("href")).toBe(
      routes.tickets,
    );
    expect(screen.getByRole("link", { name: "Sign in" }).getAttribute("href")).toBe(routes.signIn);
  });

  it("renders the labeled 320px search form with a Search action", () => {
    const { container } = renderWithAuthStore(<SiteHeader />);

    const form = container.querySelector("search form");

    expect(form?.getAttribute("action")).toBe(searchHref());
    expect(form?.getAttribute("method")).toBe("get");

    const input = screen.getByLabelText("Search events, artists, venues");

    expect(input.getAttribute("name")).toBe("q");
    expect(input.className).toContain("w-80");
    expect(screen.getByRole("button", { name: "Search" })).toBeTruthy();
  });

  it("keeps the compact menu and search triggers available", () => {
    renderWithAuthStore(<SiteHeader />);

    expect(screen.getByRole("button", { name: "Menu" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Search events" })).toBeTruthy();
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
