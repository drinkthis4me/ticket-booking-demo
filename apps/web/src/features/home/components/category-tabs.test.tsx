import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { categoryHref } from "@/lib/routes";
import { catalogCategories } from "@/test/fixtures/catalog";

import { CategoryTabs } from "./category-tabs";

describe("CategoryTabs", () => {
  it("renders a labeled navigation landmark of one link per DTO category", () => {
    render(<CategoryTabs categories={catalogCategories} />);

    const nav = screen.getByRole("navigation", { name: "Categories" });

    expect(within(nav).getAllByRole("link")).toHaveLength(catalogCategories.length);
    catalogCategories.forEach((category) => {
      const link = screen.getByRole("link", { name: `${category.name} (${category.eventCount})` });

      expect(link.getAttribute("href")).toBe(categoryHref(category.slug));
    });
  });

  it("marks only the active category with aria-current and the ink underline", () => {
    render(<CategoryTabs categories={catalogCategories} active="theater" />);

    const active = screen.getByRole("link", { name: "Theater (31)" });
    const inactive = screen.getByRole("link", { name: "Concerts (128)" });

    expect(active.getAttribute("aria-current")).toBe("page");
    expect(active.className).toContain("border-brand-ink");
    expect(active.className).toContain("border-b-2");
    expect(inactive.getAttribute("aria-current")).toBeNull();
    expect(inactive.className).toContain("border-transparent");
    expect(
      screen.getAllByRole("link").filter((link) => link.getAttribute("aria-current") === "page"),
    ).toHaveLength(1);
  });

  it("defaults the active tab to concerts when no active prop is given", () => {
    render(<CategoryTabs categories={catalogCategories} />);

    expect(screen.getByRole("link", { name: "Concerts (128)" }).getAttribute("aria-current")).toBe(
      "page",
    );
  });

  it("uses text-only tabs with an Ash baseline, Slate counts, and horizontal scroll", () => {
    render(<CategoryTabs categories={catalogCategories} />);

    const nav = screen.getByRole("navigation", { name: "Categories" });
    const list = screen.getByRole("list");
    const count = screen.getByText("(128)");

    expect(nav.className).toContain("border-ash");
    expect(nav.className).toContain("border-b");
    expect(list.className).toContain("overflow-x-auto");
    expect(list.className).toContain("no-scrollbar");
    expect(count.className).toContain("text-slate");
    expect(nav.className).not.toMatch(/rounded|shadow|bg-/);
    expect(list.firstElementChild?.className).not.toMatch(/rounded-full|bg-/);
  });

  it("shows a short line instead of links for an empty category list", () => {
    render(<CategoryTabs categories={[]} />);

    expect(screen.getByText("No categories available yet.")).toBeTruthy();
    expect(screen.queryByRole("link")).toBeNull();
  });
});
