import { readWebSource } from "@/test/source";

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CatalogSkeleton } from "./catalog-skeleton";

describe("CatalogSkeleton", () => {
  it("reserves all four catalog regions with data-slot hooks", () => {
    const { container } = render(<CatalogSkeleton />);

    expect(container.querySelector('[data-slot="catalog-skeleton"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="hero-media-skeleton"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="categories-skeleton"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="events-skeleton"]')?.children).toHaveLength(4);
    expect(container.querySelector('[data-slot="events-skeleton"]')?.className).toContain(
      "mt-6 flex flex-col gap-4 border-b",
    );
    expect(container.querySelector('[data-slot="events-skeleton"]')?.className).not.toContain(
      "space-y-4",
    );
    expect(container.querySelector('[data-slot="announcements-skeleton"]')?.children).toHaveLength(
      3,
    );
    expect(screen.getByText("On sale now")).toBeTruthy();
    expect(screen.getByText("Just announced")).toBeTruthy();
  });

  it("uses a 2px ink rule under section headings", () => {
    const { container } = render(<CatalogSkeleton />);

    const onSaleRule = screen.getByText("On sale now").parentElement;
    const announcedHeading = screen.getByText("Just announced");

    expect(onSaleRule?.className).toContain("border-b-2");
    expect(onSaleRule?.className).toContain("border-brand-ink");
    expect(announcedHeading.className).toContain("border-b-2");
    expect(announcedHeading.className).toContain("border-brand-ink");
    expect(container.querySelector("h1")).toBeNull();
  });

  it("has no motion, gradient, spinner, or retry control", () => {
    const { container } = render(<CatalogSkeleton />);
    const source = readWebSource("src/features/home/components/catalog-skeleton.tsx");

    expect(container.querySelector("button, svg")).toBeNull();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    expect(container.innerHTML).not.toMatch(/animate|shimmer|gradient|spin/);
    expect(source).not.toMatch(/animate|shimmer|gradient|spin|Button|retry/);
    expect(container.querySelector('[data-slot="hero-media-skeleton"]')?.innerHTML).toContain(
      "aspect-4/3",
    );
  });
});
