import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { BrowseUrlSync } from "./browse-url-sync";

function setUrl(url: string): void {
  window.history.replaceState(null, "", url);
}

function spyOnReplaceState(): void {
  vi.spyOn(window.history, "replaceState").mockImplementation(() => undefined);
}

describe("BrowseUrlSync", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("removes the transient page marker in place and preserves every other param", () => {
    setUrl("/events?category=concerts&city=Norfolk%2C+VA&page=3&search=harbor#results");
    spyOnReplaceState();

    const { container } = render(<BrowseUrlSync />);

    expect(container.firstChild).toBeNull();
    expect(window.history.replaceState).toHaveBeenCalledTimes(1);
    expect(window.history.replaceState).toHaveBeenCalledWith(
      null,
      "",
      "/events?category=concerts&city=Norfolk%2C+VA&search=harbor#results",
    );
  });

  it("does not touch the URL when there is no page marker", () => {
    setUrl("/events?category=concerts");
    spyOnReplaceState();

    render(<BrowseUrlSync />);

    expect(window.history.replaceState).not.toHaveBeenCalled();
  });

  it("does not add a marker when mounted at the bare events route", () => {
    setUrl("/events");
    spyOnReplaceState();

    render(<BrowseUrlSync />);

    expect(window.history.replaceState).not.toHaveBeenCalled();
  });
});
