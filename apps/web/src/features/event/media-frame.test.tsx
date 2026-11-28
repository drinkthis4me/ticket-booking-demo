import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { MediaFrame } from "./media-frame";

const date = { startsAt: "2027-03-13T20:00:00-05:00", timeZone: "America/New_York" };

describe("MediaFrame", () => {
  it("reserves the hero ratio and preloads only when asked", () => {
    const { container } = render(
      <MediaFrame
        src="https://images.unsplash.com/photo-1"
        alt="A stage"
        ratio="hero"
        sizes="100vw"
        date={date}
        preload
      />,
    );
    const frame = container.firstElementChild;
    const image = screen.getByRole("img", { name: "A stage" });

    expect(frame?.className).toContain("aspect-4/3");
    expect(frame?.className).toContain("md:aspect-video");
    expect(frame?.getAttribute("data-ratio")).toBe("hero");
    expect(image.getAttribute("data-fill")).toBe("true");
    expect(image.getAttribute("data-sizes")).toBe("100vw");
    expect(image.getAttribute("data-preload")).toBe("true");
  });

  it("keeps card images lazy and cinematic 16:9", () => {
    const { container } = render(
      <MediaFrame
        src="https://images.unsplash.com/photo-2"
        alt="A crowd"
        ratio="card"
        sizes="33vw"
        date={date}
      />,
    );
    const image = screen.getByRole("img", { name: "A crowd" });

    expect(container.firstElementChild?.className).toContain("aspect-video");
    expect(image.getAttribute("data-preload")).toBeNull();
  });

  it("renders the Concrete date-stamp fallback without an icon", () => {
    const { container } = render(<MediaFrame alt="" ratio="card" sizes="33vw" date={date} />);
    const fallback = container.querySelector('[data-slot="media-fallback"]');

    expect(fallback).not.toBeNull();
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("svg")).toBeNull();
    expect(screen.getByText("Sat, Mar 13")).toBeTruthy();
    expect(container.firstElementChild?.className).toContain("bg-concrete");
  });
});
