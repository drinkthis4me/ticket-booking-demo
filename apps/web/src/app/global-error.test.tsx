import { fireEvent, render, screen, within } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/font/google", () => ({
  Archivo: () => ({ variable: "--font-archivo", className: "font-archivo" }),
}));

import { routes } from "@/lib/routes";

import GlobalError from "./global-error";

const error = new Error("root layout exploded");
const title = "Something went wrong | LiveTickets";
const description = "Try again. If you were buying tickets, check My tickets before paying again.";

function expectClasses(element: Element | null, ...classNames: string[]) {
  expect(element).not.toBeNull();

  const className = element?.className ?? "";

  for (const name of classNames) {
    expect(className).toContain(name);
  }
}

describe("GlobalError", () => {
  it("owns its document shell, title, and wordmark", () => {
    const markup = renderToStaticMarkup(<GlobalError error={error} retry={vi.fn()} />);

    expect(markup).toMatch(/<html lang="en" class="[^"]*--font-archivo[^"]*font-archivo[^"]*">/);
    expect(markup).toMatch(
      /<body class="[^"]*bg-paper[^"]*min-h-screen[^"]*flex-col[^"]*font-sans[^"]*antialiased[^"]*">/,
    );
    expect(markup).toContain(`<title>${title}</title>`);

    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);

    try {
      render(<GlobalError error={error} retry={vi.fn()} />);

      expect(screen.getByRole("link", { name: "LiveTickets" }).getAttribute("href")).toBe(
        routes.home,
      );
      expectClasses(screen.getByRole("banner"), "h-14", "border-b", "md:h-16");
    } finally {
      consoleError.mockRestore();
    }
  });

  it("renders the 500 ledger notice, recovery actions, and error log", () => {
    const retry = vi.fn();
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);

    try {
      const { container } = render(<GlobalError error={error} retry={retry} />);

      const alert = screen.getByRole("alert");

      expect(alert.getAttribute("data-status")).toBe("500");
      expect(within(alert).getByText("500").className).toContain("tabular");
      expect(within(alert).getByText("Something went wrong").className).toContain("text-signal");
      expect(
        screen.getByRole("heading", { level: 1, name: "We couldn’t load this page." }),
      ).toBeTruthy();
      expect(screen.getByText(description)).toBeTruthy();
      expect(container.querySelector('[data-slot="status-page"]')).not.toBeNull();
      expect(consoleError).toHaveBeenCalledWith(error);

      fireEvent.click(screen.getByRole("button", { name: "Try again" }));

      expect(retry).toHaveBeenCalledTimes(1);

      const tickets = screen.getByRole("link", { name: "My tickets" });

      expect(tickets.getAttribute("href")).toBe(routes.tickets);
      expect(tickets.className).toContain("underline");
      expect(tickets.className).toContain("type-small");
    } finally {
      consoleError.mockRestore();
    }
  });

  it("does not render the normal site header search or navigation", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);

    try {
      const { container } = render(<GlobalError error={error} retry={vi.fn()} />);

      expect(screen.getByRole("banner")).toBeTruthy();
      expect(screen.queryByRole("navigation", { name: "Main" })).toBeNull();
      expect(screen.queryByRole("link", { name: "Events" })).toBeNull();
      expect(screen.queryByRole("link", { name: "Venues" })).toBeNull();
      expect(screen.queryByLabelText("Search events, artists, venues")).toBeNull();
      expect(screen.queryByRole("button", { name: "Search" })).toBeNull();
      expect(screen.queryByRole("button", { name: "Search events" })).toBeNull();
      expect(screen.queryByRole("button", { name: "Menu" })).toBeNull();
      expect(screen.queryByRole("button", { name: "Account" })).toBeNull();
      expect(container.querySelector("search, #site-search")).toBeNull();
      expect(container.querySelector("header")?.className).not.toContain("sticky");
      expect(container.querySelector("header")?.className).not.toContain("bg-paper");
    } finally {
      consoleError.mockRestore();
    }
  });
});
