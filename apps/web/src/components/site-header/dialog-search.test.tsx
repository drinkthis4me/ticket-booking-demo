import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import * as nextNavigation from "next/navigation";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SearchDialog } from "./dialog-search";

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

const searchLabel = "Search events, artists, venues";

async function openSearchDialog() {
  const trigger = screen.getByRole("button", { name: "Search events" });

  fireEvent.click(trigger);

  const dialog = await screen.findByRole("dialog");

  return { trigger, dialog };
}

describe("HeaderSearch", () => {
  beforeEach(() => {
    pushMock.mockReset();
    vi.spyOn(nextNavigation, "useRouter").mockReturnValue({
      push: pushMock,
      refresh: vi.fn(),
      replace: vi.fn(),
      back: vi.fn(),
      forward: vi.fn(),
      prefetch: vi.fn(),
    } as never);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("exposes a labeled dialog trigger that reflects its open state", () => {
    render(<SearchDialog />);

    const trigger = screen.getByRole("button", { name: "Search events" });

    expect(trigger.getAttribute("aria-haspopup")).toBe("dialog");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(trigger);

    expect(trigger.getAttribute("aria-expanded")).toBe("true");
  });

  it("opens a single labeled dialog with the search form", async () => {
    render(<SearchDialog />);

    const { dialog } = await openSearchDialog();

    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    expect(within(dialog).getByRole("heading", { name: "Search events" })).toBeTruthy();
    expect(within(dialog).getByText("Search events, artists, and venues.")).toBeTruthy();

    const input = within(dialog).getByLabelText(searchLabel);

    expect(input.id).toBe("header-search");
    expect(input.getAttribute("name")).toBe("search");
    expect(input.getAttribute("type")).toBe("search");
    expect(within(dialog).getByRole("button", { name: "Search" })).toBeTruthy();
    expect(within(dialog).getByRole("button", { name: "Cancel" })).toBeTruthy();
  });

  it("focuses the input when the dialog opens", async () => {
    render(<SearchDialog />);

    await openSearchDialog();

    await waitFor(() => expect(document.activeElement).toBe(screen.getByLabelText(searchLabel)));
  });

  it("pushes an encoded search href on submit and closes the dialog", async () => {
    render(<SearchDialog />);

    const { dialog } = await openSearchDialog();

    fireEvent.change(within(dialog).getByLabelText(searchLabel), {
      target: { value: "  harbor lights  " },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Search" }));

    expect(pushMock).toHaveBeenCalledTimes(1);
    expect(pushMock).toHaveBeenCalledWith("/events?search=harbor%20lights");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it.each(["", "   "])("pushes the browse index for a blank term %j", async (term) => {
    render(<SearchDialog />);

    const { dialog } = await openSearchDialog();

    fireEvent.change(within(dialog).getByLabelText(searchLabel), { target: { value: term } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Search" }));

    expect(pushMock).toHaveBeenCalledTimes(1);
    expect(pushMock).toHaveBeenCalledWith("/events");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("closes from Cancel without navigating and restores trigger focus", async () => {
    render(<SearchDialog />);

    const { trigger, dialog } = await openSearchDialog();

    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(pushMock).not.toHaveBeenCalled();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(trigger);
  });

  it("closes on Escape and returns focus to the trigger", async () => {
    render(<SearchDialog />);

    const { trigger } = await openSearchDialog();

    fireEvent.keyDown(document, { key: "Escape", code: "Escape" });

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(trigger);
  });

  it("declares icon-only and labeled trigger styles without relying on breakpoints", () => {
    render(<SearchDialog />);

    const trigger = screen.getByRole("button", { name: "Search events" });
    const label = trigger.querySelector("span");

    expect(trigger.className).toContain("h-11");
    expect(trigger.className).toContain("w-11");
    expect(trigger.className).toContain("lg:h-10");
    expect(trigger.className).toContain("lg:w-auto");
    expect(label?.textContent).toBe("Search");
    expect(label?.className).toContain("hidden");
    expect(label?.className).toContain("lg:inline");
  });

  it("declares full-screen and 560px panel styles without relying on breakpoints", async () => {
    render(<SearchDialog />);

    const { dialog } = await openSearchDialog();

    expect(dialog.className).toContain("h-full");
    expect(dialog.className).toContain("w-full");
    expect(dialog.className).toContain("max-w-none");
    expect(dialog.className).toContain("md:h-auto");
    // Tailwind normalizes the arbitrary 560px value to the equivalent `140` token.
    expect(dialog.className).toMatch(/md:max-w-(?:140|\[560px\])/);
  });
});
