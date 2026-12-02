import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EventDetailSkeleton } from "./event-detail-skeleton";

describe("EventDetailSkeleton", () => {
  it("renders a busy loading container with placeholder blocks and no retry", () => {
    const { container } = render(<EventDetailSkeleton />);

    const root = container.querySelector('[data-slot="event-detail-skeleton"]');

    expect(root).not.toBeNull();
    expect(root?.getAttribute("aria-busy")).toBe("true");
    expect(root?.getAttribute("aria-label")).toBe("Loading event");
    expect(root?.querySelectorAll('[data-slot="skeleton"]').length).toBeGreaterThan(0);
    expect(container.querySelector("button")).toBeNull();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
    expect(container.querySelector("svg")).toBeNull();
    expect(container.innerHTML).not.toMatch(/animate|shimmer|pulse|gradient|spin/);
  });
});
