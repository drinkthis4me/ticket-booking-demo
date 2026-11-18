import { render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/font/google", () => ({
  Archivo: () => ({ variable: "--font-archivo", className: "font-archivo" }),
}));

import RootLayout, { metadata, viewport } from "./layout";

describe("RootLayout", () => {
  it("renders one banner, one main, and one contentinfo", () => {
    render(
      <RootLayout>
        <p>Page content</p>
      </RootLayout>,
    );

    expect(screen.getAllByRole("banner")).toHaveLength(1);
    expect(screen.getAllByRole("main")).toHaveLength(1);
    expect(screen.getAllByRole("contentinfo")).toHaveLength(1);
    expect(screen.getByRole("main").getAttribute("id")).toBe("main");
    expect(screen.getByText("Page content")).toBeTruthy();
  });

  it("makes the body a min-h-screen flex column", () => {
    const markup = renderToStaticMarkup(
      <RootLayout>
        <p>Page content</p>
      </RootLayout>,
    );
    const bodyClass = markup.match(/<body class="([^"]*)"/)?.[1] ?? "";

    expect(bodyClass).toContain("min-h-screen");
    expect(bodyClass).toContain("flex-col");
  });

  it("declares the page metadata and paper theme color", () => {
    expect(metadata.title).toBe("LiveTickets — Live events, concerts, and theater tickets");
    expect(viewport.themeColor).toBe("#FAFBFC");
  });
});
