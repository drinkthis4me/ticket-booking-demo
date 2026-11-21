import { render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { UserResponse } from "@ticket-booking/types";

vi.mock("next/font/google", () => ({
  Archivo: () => ({ variable: "--font-archivo", className: "font-archivo" }),
}));

vi.mock("@/features/auth/lib/actions", () => ({
  signOutAction: vi.fn(),
}));

const { resolveSession } = vi.hoisted(() => ({ resolveSession: vi.fn() }));

vi.mock("@/lib/api/data-access-layer", () => ({ resolveSession }));

import { useAuthStore } from "@/store/auth-store";

import RootLayout, { metadata, viewport } from "./layout";

const signedInUser: UserResponse = {
  id: "user-1",
  email: "james@example.com",
  emailVerified: false,
  name: null,
  role: [],
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("RootLayout", () => {
  beforeEach(() => {
    resolveSession.mockReset();
    resolveSession.mockResolvedValue(null);
    useAuthStore.setState({ user: null });
  });

  it("renders one banner, one main, and one contentinfo", async () => {
    render(await RootLayout({ children: <p>Page content</p> }));

    expect(screen.getAllByRole("banner")).toHaveLength(1);
    expect(screen.getAllByRole("main")).toHaveLength(1);
    expect(screen.getAllByRole("contentinfo")).toHaveLength(1);
    expect(screen.getByRole("main").getAttribute("id")).toBe("main");
    expect(screen.getByText("Page content")).toBeTruthy();
  });

  it("makes the body a min-h-screen flex column", async () => {
    const markup = renderToStaticMarkup(await RootLayout({ children: <p>Page content</p> }));
    const bodyClass = markup.match(/<body class="([^"]*)"/)?.[1] ?? "";

    expect(bodyClass).toContain("min-h-screen");
    expect(bodyClass).toContain("flex-col");
  });

  it("reads the session from the server and seeds the header", async () => {
    resolveSession.mockResolvedValueOnce(signedInUser);

    render(await RootLayout({ children: <p>Page content</p> }));

    expect(resolveSession).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole("button", { name: "Account" })).toBeTruthy();
    expect(useAuthStore.getState().user).toEqual(signedInUser);
  });

  it("declares the page metadata and paper theme color", () => {
    expect(metadata.title).toBe("LiveTickets — Live events, concerts, and theater tickets");
    expect(viewport.themeColor).toBe("#FAFBFC");
  });
});
