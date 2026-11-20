import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DateStamp } from "./date-stamp";

const startsAt = "2027-03-13T20:00:00-05:00";
const timeZone = "America/New_York";

describe("DateStamp", () => {
  it("renders the weekday and month-day lines", () => {
    render(<DateStamp startsAt={startsAt} timeZone={timeZone} />);

    expect(screen.getByText("Sat")).toBeTruthy();
    expect(screen.getByText("Mar 13")).toBeTruthy();
  });

  it("exposes one readable date to assistive tech", () => {
    render(<DateStamp startsAt={startsAt} timeZone={timeZone} />);

    expect(screen.getByText("Sat, Mar 13")).toBeTruthy();
  });

  it("stays at the 48px column when compact", () => {
    const { container } = render(<DateStamp startsAt={startsAt} timeZone={timeZone} compact />);
    const stamp = container.firstElementChild;

    expect(stamp?.className).toContain("w-12");
    expect(stamp?.className).not.toContain("md:w-16");
  });

  it("uses Brand Ink for both lines in the fallback tone", () => {
    render(<DateStamp startsAt={startsAt} timeZone={timeZone} tone="ink" />);

    const lines = screen.getAllByText(/^(Sat|Mar 13)$/);
    lines.forEach((line) => expect(line.className).toContain("text-brand-ink"));
  });
});
