import { render, screen, within } from "@testing-library/react";
import Link from "next/link";
import { describe, expect, it } from "vitest";

import { StatusPage } from "./status-page";

function expectClasses(element: Element | null, ...classNames: string[]) {
  expect(element).not.toBeNull();

  const className = element?.className ?? "";

  for (const name of classNames) {
    expect(className).toContain(name);
  }
}

describe("StatusPage", () => {
  it("renders the code, label, heading, description, and children", () => {
    const { container } = render(
      <StatusPage
        code="500"
        label="Something went wrong"
        title="We couldn’t load this page."
        description="Try again. If you were buying tickets, check My tickets before paying again."
      >
        <button type="button">Try again</button>
        <Link href="/tickets">My tickets</Link>
      </StatusPage>,
    );

    const status = container.querySelector('[data-slot="status-page"]');

    expect(status?.getAttribute("data-status")).toBe("500");
    expect(screen.getByText("500")).toBeTruthy();
    expect(screen.getByText("Something went wrong")).toBeTruthy();
    expect(
      screen.getByRole("heading", { level: 1, name: "We couldn’t load this page." }),
    ).toBeTruthy();
    expect(
      screen.getByText(
        "Try again. If you were buying tickets, check My tickets before paying again.",
      ),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "My tickets" }).getAttribute("href")).toBe("/tickets");
  });

  it("announces a labelled status as an alert tied to the heading", () => {
    render(
      <StatusPage
        code="503"
        label="Service unavailable"
        title="We’re taking a short break."
        description="Please try again in a moment."
      >
        <button type="button">Try again</button>
      </StatusPage>,
    );

    const alert = screen.getByRole("alert");

    expect(alert.getAttribute("data-status")).toBe("503");
    expect(alert.getAttribute("aria-labelledby")).toBe("status-page-title");
    expect(within(alert).getByText("Service unavailable")).toBeTruthy();
    expect(
      within(alert).getByRole("heading", { level: 1, name: "We’re taking a short break." }),
    ).toBeTruthy();
  });

  it("omits the signal label and alert role for an unmatched URL", () => {
    const { container } = render(
      <StatusPage
        code="404"
        title="This page isn’t here."
        description="The link may be out of date."
      >
        <Link href="/events">Browse events</Link>
      </StatusPage>,
    );

    const status = screen.getByRole("region", { name: "This page isn’t here." });

    expect(status.getAttribute("role")).toBeNull();
    expect(status.getAttribute("data-status")).toBe("404");
    expect(container.textContent).not.toContain("Something went wrong");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("link", { name: "Browse events" }).getAttribute("href")).toBe(
      "/events",
    );
  });

  it("uses the ledger layout and type treatments", () => {
    const { container } = render(
      <StatusPage
        code="404"
        label="Not found"
        title="This page isn’t here."
        description="The link may be out of date."
      >
        <button type="button">Browse events</button>
      </StatusPage>,
    );

    const status = container.querySelector('[data-slot="status-page"]');
    const heading = screen.getByRole("heading", { level: 1 });

    expectClasses(status, "page-container", "pt-8", "pb-16", "md:pt-12", "md:pb-24");
    expect(status?.getAttribute("aria-labelledby")).toBe(heading.id);
    expectClasses(container.querySelector(".grid-12"), "grid-12");
    expectClasses(
      container.querySelector(".col-span-4"),
      "col-span-4",
      "md:col-span-8",
      "lg:col-span-7",
    );
    expectClasses(
      container.querySelector(".border-t"),
      "border-ash",
      "items-baseline",
      "justify-between",
      "border-t",
      "pt-3",
    );
    expectClasses(screen.getByText("404"), "type-caption", "text-slate", "tabular");
    expectClasses(screen.getByText("Not found"), "type-caption", "text-signal");
    expectClasses(heading, "type-display-2", "mt-8", "md:mt-12");
    expectClasses(
      screen.getByText("The link may be out of date."),
      "type-body-lg",
      "text-slate",
      "mt-3",
      "max-w-[52ch]",
      "md:mt-4",
    );
    expectClasses(
      container.querySelector(".flex.flex-wrap"),
      "mt-8",
      "flex",
      "flex-wrap",
      "items-center",
      "gap-4",
      "md:gap-6",
    );
  });
});
