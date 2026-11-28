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

  it("renders the 44px menu icon trigger with an explicit label", () => {
    renderWithAuthStore(<CompactHeader />);

    const menu = screen.getByRole("button", { name: "Menu" });

    expect(menu.className).toContain("h-11");
    expect(menu.className).toContain("w-11");
    expect(screen.queryByRole("button", { name: "Search events" })).toBeNull();
  });

  describe("Menu sheet", () => {
    it("opens the menu sheet with the navigation list", async () => {
      renderWithAuthStore(<CompactHeader />);

      fireEvent.click(screen.getByRole("button", { name: "Menu" }));

      const dialog = await screen.findByRole("dialog");

      expect(within(dialog).getByRole("heading", { name: "Menu" })).toBeTruthy();
      expect(within(dialog).getByRole("link", { name: "Events" }).getAttribute("href")).toBe(
        routes.events,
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

    it("closes the menu sheet on Escape and returns focus to the trigger", async () => {
      renderWithAuthStore(<CompactHeader />);

      const trigger = screen.getByRole("button", { name: "Menu" });

      fireEvent.click(trigger);
      await screen.findByRole("dialog");

      fireEvent.keyDown(document, { key: "Escape", code: "Escape" });

      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(document.activeElement).toBe(trigger);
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
});
