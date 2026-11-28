import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DateStamp } from "./date-stamp";

const startsAt = "2027-03-13T20:00:00-05:00";
const timeZone = "America/New_York";

describe("DateStamp", () => {
  it("renders a one-line slate date", () => {
    render(<DateStamp startsAt={startsAt} timeZone={timeZone} />);

    const stamp = screen.getByText("Sat, Mar 13");
    expect(stamp.className).toContain("text-slate");
    expect(stamp.className).toContain("tabular");
    expect(stamp.className).toContain("type-caption");
  });

  it("uses Brand Ink in the fallback tone", () => {
    render(<DateStamp startsAt={startsAt} timeZone={timeZone} tone="ink" />);

    const stamp = screen.getByText("Sat, Mar 13");
    expect(stamp.className).toContain("text-brand-ink");
  });
});
