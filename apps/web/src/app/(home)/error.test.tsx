import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import HomeError from "./error";

describe("HomeError", () => {
  it("renders plain safety-net copy and one retry action", () => {
    const retry = vi.fn();
    const { container } = render(
      <HomeError
        error={{ message: "boom", digest: "abc123" } as Error & { digest?: string }}
        retry={retry}
      />,
    );

    expect(container.querySelector('[data-slot="home-error"]')).not.toBeNull();
    expect(screen.getByText("We couldn’t load this page.")).toBeTruthy();
    expect(screen.getByText("Something unexpected happened. Please try again.")).toBeTruthy();
    expect(
      screen.getByText("Something unexpected happened. Please try again.").className,
    ).toContain("max-w-[52ch]");

    const buttons = screen.getAllByRole("button");

    expect(buttons).toHaveLength(1);
    expect(buttons[0]?.textContent).toBe("Try again");
    expect(container.querySelector("svg, img")).toBeNull();

    fireEvent.click(buttons[0] as HTMLButtonElement);

    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("does not reuse the in-region catalog fallback slots", () => {
    const { container } = render(<HomeError error={new Error("boom")} retry={vi.fn()} />);

    expect(container.querySelector('[data-slot="catalog-error-fallback"]')).toBeNull();
    expect(container.querySelector('[data-slot="hero-media-fallback"]')).toBeNull();
    expect(container.querySelector('[data-slot="events-fallback"]')).toBeNull();
  });
});
