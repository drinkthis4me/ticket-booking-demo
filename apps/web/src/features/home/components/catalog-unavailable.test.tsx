import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CatalogUnavailable } from "./catalog-unavailable";

const message = "Catalog is temporarily unavailable.";

function renderFallback() {
  return render(<CatalogUnavailable message={message} />);
}

describe("CatalogUnavailable", () => {
  it("keeps the four catalog regions with compact fallback copy", () => {
    const { container } = renderFallback();

    expect(container.querySelector('[data-slot="catalog-unavailable"]')).not.toBeNull();

    const label = screen.getByText("Something went wrong");

    expect(label.className).toContain("type-caption");
    expect(label.className).toContain("text-signal");

    const description = screen.getByText(message);

    expect(description.className).toContain("type-small");
    expect(description.className).toContain("max-w-[52ch]");
    expect(message.length).toBeLessThanOrEqual(52);

    expect(container.querySelector('[data-slot="hero-media-fallback"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="hero-caption-fallback"]')?.textContent).toContain(
      "Featured event unavailable",
    );
    expect(container.querySelector('[data-slot="categories-fallback"]')?.textContent).toContain(
      "Categories unavailable",
    );
    expect(container.querySelector('[data-slot="events-fallback"]')?.textContent).toContain(
      "Events unavailable",
    );
    expect(container.querySelector('[data-slot="announcements-fallback"]')?.textContent).toContain(
      "Announcements unavailable",
    );

    expect(screen.getByRole("heading", { name: "On sale now" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Just announced" })).toBeTruthy();
  });

  it("announces the failure in a single alert region", () => {
    renderFallback();

    const alerts = screen.getAllByRole("alert");
    const alert = alerts[0] as HTMLElement;

    expect(alerts).toHaveLength(1);
    expect(within(alert).getByText("Something went wrong")).toBeTruthy();
    expect(within(alert).getByText(message)).toBeTruthy();
  });

  it("stays text-only with no retry control", () => {
    const { container } = renderFallback();

    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByText("Try again")).toBeNull();
    expect(container.querySelector("img, svg")).toBeNull();
    expect(container.textContent).not.toContain("●");
    expect(container.innerHTML).not.toMatch(/rounded-full|bg-red-|bg-signal/);
    expect(container.firstElementChild?.className).not.toMatch(/text-center|items-center/);
  });
});
