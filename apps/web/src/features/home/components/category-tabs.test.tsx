import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { homeCatalog } from "@/features/home/lib/catalog";
import { categoryHref } from "@/lib/routes";

import { CategoryTabs } from "./category-tabs";

describe("CategoryTabs", () => {
  it("renders a labeled navigation landmark of links", () => {
    render(<CategoryTabs categories={homeCatalog.categories} />);

    expect(screen.getByRole("navigation", { name: "Categories" })).toBeTruthy();
    expect(screen.getAllByRole("link")).toHaveLength(5);
  });

  it("shows every label with its count in parentheses", () => {
    render(<CategoryTabs categories={homeCatalog.categories} />);

    const expected = [
      ["Concerts", 128],
      ["Comedy", 46],
      ["Theater", 31],
      ["Sports", 52],
      ["Festivals", 18],
    ] as const;

    expected.forEach(([name, count]) => {
      const link = screen.getByRole("link", { name: `${name} (${count})` });

      expect(link.getAttribute("href")).toBe(categoryHref(name.toLowerCase()));
    });
  });

  it("marks only the active category with aria-current and the ink underline", () => {
    render(<CategoryTabs categories={homeCatalog.categories} />);

    const active = screen.getByRole("link", { name: "Concerts (128)" });
    const inactive = screen.getByRole("link", { name: "Comedy (46)" });

    expect(active.getAttribute("aria-current")).toBe("page");
    expect(active.className).toContain("border-brand-ink");
    expect(inactive.getAttribute("aria-current")).toBeNull();
    expect(inactive.className).toContain("border-transparent");
  });

  it("scrolls horizontally without a scrollbar below md", () => {
    render(<CategoryTabs categories={homeCatalog.categories} />);

    const list = screen.getByRole("list");

    expect(list.className).toContain("overflow-x-auto");
    expect(list.className).toContain("no-scrollbar");
  });
});
