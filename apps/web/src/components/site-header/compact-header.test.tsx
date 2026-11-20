import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { routes } from "@/lib/routes";

import { CompactHeader } from "./compact-header";

describe("CompactHeader", () => {
  it("renders two 44px icon triggers with explicit labels", () => {
    render(<CompactHeader />);

    const menu = screen.getByRole("button", { name: "Menu" });
    const search = screen.getByRole("button", { name: "Search events" });

    expect(menu.className).toContain("h-11");
    expect(menu.className).toContain("w-11");
    expect(search.className).toContain("h-11");
    expect(search.className).toContain("w-11");
  });

  describe("Menu sheet", () => {
    it("opens the menu sheet with the navigation list", async () => {
      render(<CompactHeader />);

      fireEvent.click(screen.getByRole("button", { name: "Menu" }));

      const dialog = await screen.findByRole("dialog");

      expect(within(dialog).getByRole("heading", { name: "Menu" })).toBeTruthy();
      expect(within(dialog).getByRole("link", { name: "Events" }).getAttribute("href")).toBe(
        routes.browse,
      );
      expect(within(dialog).getByRole("link", { name: "Venues" }).getAttribute("href")).toBe(
        routes.venues,
      );
      expect(within(dialog).getByRole("link", { name: "My tickets" }).getAttribute("href")).toBe(
        routes.tickets,
      );
      expect(within(dialog).getByRole("link", { name: "Sign in" }).getAttribute("href")).toBe(
        routes.signIn,
      );
    });

    it("closes the menu sheet from close button", async () => {
      render(<CompactHeader />);

      fireEvent.click(screen.getByRole("button", { name: "Menu" }));

      const dialog = await screen.findByRole("dialog");

      fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));

      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    });
  });

  describe("Search sheet", () => {
    it("opens one sheet with the focused search form", async () => {
      render(<CompactHeader />);

      fireEvent.click(screen.getByRole("button", { name: "Search events" }));

      const dialog = await screen.findByRole("dialog");
      const input = within(dialog).getByLabelText("Search events, artists, venues");

      await waitFor(() => expect(document.activeElement).toBe(input));
      expect(within(dialog).getByRole("button", { name: "Search" })).toBeTruthy();
      expect(within(dialog).getByRole("button", { name: "Cancel" })).toBeTruthy();
      expect(screen.getAllByRole("dialog")).toHaveLength(1);
    });

    it("closes the sheet on Escape and returns focus to the trigger", async () => {
      render(<CompactHeader />);

      const trigger = screen.getByRole("button", { name: "Menu" });

      fireEvent.click(trigger);
      await screen.findByRole("dialog");

      fireEvent.keyDown(document, { key: "Escape", code: "Escape" });

      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(document.activeElement).toBe(trigger);
    });

    it("closes the search sheet from Cancel", async () => {
      render(<CompactHeader />);

      fireEvent.click(screen.getByRole("button", { name: "Search events" }));

      const dialog = await screen.findByRole("dialog");

      fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));

      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    });

    it("closes the sheet from close button", async () => {
      render(<CompactHeader />);

      fireEvent.click(screen.getByRole("button", { name: "Search events" }));

      const dialog = await screen.findByRole("dialog");

      fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));

      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    });
  });
});
