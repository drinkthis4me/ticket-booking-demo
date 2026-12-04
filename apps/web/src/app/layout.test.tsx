import { use, useContext, useEffect } from "react";
import { act, render, screen, waitFor } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/font/google", () => ({
  Archivo: () => ({ variable: "--font-archivo", className: "font-archivo" }),
}));

vi.mock("@/features/auth/lib/actions", () => ({
  signOutAction: vi.fn(),
}));

const { sessionHydration } = vi.hoisted(() => ({
  sessionHydration: { fail: false },
}));

vi.mock("@/lib/auth/data-access-layer", () => ({
  resolveSession: vi.fn(),
  guestOnly: vi.fn(),
}));

// Make the async Server Component Suspense-compatible for RTL's client renderer.
vi.mock("@/features/auth/components/session-hydrator", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/features/auth/components/session-hydrator")>();

  return {
    SessionHydrator: () => {
      if (sessionHydration.fail) {
        throw new Error("session /me failed");
      }

      return use(actual.SessionHydrator());
    },
  };
});

import type { ConfirmedSession } from "@/lib/auth/session-state";
import { guestSession } from "@/lib/auth/session-state";
import { AuthStoreContext, type AuthStoreApi } from "@/providers/auth-store-provider";
import { signedInUser } from "../test/fixtures/catalog";
import { resolveSession as resolveSessionImport } from "@/lib/auth/data-access-layer";

const resolveSession = vi.mocked(resolveSessionImport);

const authenticatedSession: ConfirmedSession = { status: "authenticated", user: signedInUser };

import RootLayout, { metadata, viewport } from "./layout";

/**
 * RootLayout owns its provider, so capture the exact store it creates instead
 * of substituting a mock provider.
 */
let capturedStore!: AuthStoreApi;

function CaptureAuthStore() {
  const store = useContext(AuthStoreContext);

  if (!store) {
    throw new Error("RootLayout did not provide AuthStoreContext");
  }

  useEffect(() => {
    capturedStore = store;
  }, [store]);

  return null;
}

function children() {
  return (
    <>
      <p>Page content</p>
      <CaptureAuthStore />
    </>
  );
}

describe("RootLayout", () => {
  beforeEach(() => {
    resolveSession.mockReset();
    resolveSession.mockReturnValue(new Promise<ConfirmedSession>(() => undefined));
    sessionHydration.fail = false;
  });

  it("renders the static shell before session data is available", () => {
    render(RootLayout({ children: children() }));

    expect(screen.getAllByRole("banner")).toHaveLength(1);
    expect(screen.getAllByRole("main")).toHaveLength(1);
    expect(screen.getAllByRole("contentinfo")).toHaveLength(1);
    expect(screen.getByRole("main").getAttribute("id")).toBe("main");
    expect(screen.getByText("Page content")).toBeTruthy();
    expect(resolveSession).toHaveBeenCalledTimes(1);
  });

  it("makes the body a min-h-screen flex column", () => {
    const markup = renderToStaticMarkup(RootLayout({ children: children() }));
    const bodyClass = markup.match(/<body class="([^"]*)"/)?.[1] ?? "";

    expect(bodyClass).toContain("min-h-screen");
    expect(bodyClass).toContain("flex-col");
  });

  it("seeds the header from the streamed session hydrator", async () => {
    resolveSession.mockResolvedValue(authenticatedSession);

    await act(async () => {
      render(RootLayout({ children: children() }));
    });

    expect(await screen.findByRole("button", { name: "Account" })).toBeTruthy();
    expect(capturedStore.getState().status).toBe("authenticated");
    expect(capturedStore.getState().user).toEqual(signedInUser);
  });

  it("contains session hydration failures with the session boundary", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    let view!: ReturnType<typeof render>;

    try {
      resolveSession.mockResolvedValue(guestSession);

      await act(async () => {
        view = render(RootLayout({ children: children() }));
      });

      act(() => {
        capturedStore.getState().setSession(authenticatedSession);
      });

      sessionHydration.fail = true;

      await act(async () => {
        view.rerender(RootLayout({ children: children() }));
      });

      await waitFor(() => expect(capturedStore.getState().status).toBe("guest"));
      expect(capturedStore.getState().user).toBeNull();
    } finally {
      sessionHydration.fail = false;
      consoleError.mockRestore();
    }
  });

  it("declares the page metadata and paper theme color", () => {
    expect(metadata.title).toBe("LiveTickets — Live events, concerts, and theater tickets");
    expect(viewport.themeColor).toBe("#FAFBFC");
  });
});
