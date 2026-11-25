import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { routes } from "@/lib/routes";
import { renderWithAuthStore } from "@/test/auth-store-test-utils";
import { signedInUser } from "@/test/fixtures/catalog";

const { signOutMock } = vi.hoisted(() => ({ signOutMock: vi.fn() }));

vi.mock("@/features/auth/lib/actions", () => ({ signOutAction: signOutMock }));

import { CompactHeader } from "./compact-header";

describe("CompactHeader", () => {
  beforeEach(() => {
    signOutMock.mockReset();
    signOutMock.mockResolvedValue(undefined);
  });

  it("renders two 44px icon triggers with explicit labels", () => {
    renderWithAuthStore(<CompactHeader />);

    const menu = screen.getByRole("button", { name: "Menu" });
    const search = screen.getByRole("button", { name: "Search events" });

    expect(menu.className).toContain("h-11");
    expect(menu.className).toContain("w-11");
    expect(search.className).toContain("h-11");
    expect(search.className).toContain("w-11");
  });

  describe("Menu sheet", () => {
    it("opens the menu sheet with the navigation list", async () => {
      renderWithAuthStore(<CompactHeader />);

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
      renderWithAuthStore(<CompactHeader />);

      fireEvent.click(screen.getByRole("button", { name: "Menu" }));

      const dialog = await screen.findByRole("dialog");

      fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));

      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    });

    it("signs out from the sheet and clears the store to guest", async () => {
      const { store } = renderWithAuthStore(<CompactHeader />, { user: signedInUser });
      const pathBeforeSignOut = window.location.pathname;

      fireEvent.click(screen.getByRole("button", { name: "Menu" }));

      const dialog = await screen.findByRole("dialog");

      expect(within(dialog).getByText(signedInUser.email)).toBeTruthy();

      fireEvent.click(within(dialog).getByRole("button", { name: "Sign out" }));

      await waitFor(() => expect(signOutMock).toHaveBeenCalledTimes(1));
      await waitFor(() => expect(store.getState().status).toBe("guest"));
      expect(store.getState().user).toBeNull();
      expect(window.location.pathname).toBe(pathBeforeSignOut);
    });

    it("clears the store to guest even when sign-out fails", async () => {
      signOutMock.mockRejectedValueOnce(new Error("network down"));
      const { store } = renderWithAuthStore(<CompactHeader />, { user: signedInUser });

      fireEvent.click(screen.getByRole("button", { name: "Menu" }));

      const dialog = await screen.findByRole("dialog");

      fireEvent.click(within(dialog).getByRole("button", { name: "Sign out" }));

      await waitFor(() => expect(store.getState().status).toBe("guest"));
      expect(store.getState().user).toBeNull();
    });
  });

  describe("Search sheet", () => {
    it("opens one sheet with the focused search form", async () => {
      renderWithAuthStore(<CompactHeader />);

      fireEvent.click(screen.getByRole("button", { name: "Search events" }));

      const dialog = await screen.findByRole("dialog");
      const input = within(dialog).getByLabelText("Search events, artists, venues");

      await waitFor(() => expect(document.activeElement).toBe(input));
      expect(within(dialog).getByRole("button", { name: "Search" })).toBeTruthy();
      expect(within(dialog).getByRole("button", { name: "Cancel" })).toBeTruthy();
      expect(screen.getAllByRole("dialog")).toHaveLength(1);
    });

    it("closes the sheet on Escape and returns focus to the trigger", async () => {
      renderWithAuthStore(<CompactHeader />);

      const trigger = screen.getByRole("button", { name: "Menu" });

      fireEvent.click(trigger);
      await screen.findByRole("dialog");

      fireEvent.keyDown(document, { key: "Escape", code: "Escape" });

      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(document.activeElement).toBe(trigger);
    });

    it("closes the search sheet from Cancel", async () => {
      renderWithAuthStore(<CompactHeader />);

      fireEvent.click(screen.getByRole("button", { name: "Search events" }));

      const dialog = await screen.findByRole("dialog");

      fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));

      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    });

    it("closes the sheet from close button", async () => {
      renderWithAuthStore(<CompactHeader />);

      fireEvent.click(screen.getByRole("button", { name: "Search events" }));

      const dialog = await screen.findByRole("dialog");

      fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));

      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    });
  });
});
