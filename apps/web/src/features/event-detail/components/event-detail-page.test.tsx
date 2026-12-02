import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { categoryHref, routes } from "@/lib/routes";
import {
  eventDetail,
  makeEventDetail,
  type EventDetailOverrides,
} from "@/test/fixtures/event-detail";

import { EventDetailPage } from "./event-detail-page";

const DETAIL_DATE = "Saturday, March 13, 2027, 8:00 PM ET";
const FEE_SENTENCE =
  "Face value, service fee, and facility fee are itemized in checkout. The price shown here is the total.";

function renderDetail(overrides: EventDetailOverrides = {}) {
  return render(<EventDetailPage event={makeEventDetail(overrides)} />);
}

function scope(selector: string): HTMLElement {
  const element = document.querySelector(selector);

  if (!(element instanceof HTMLElement)) {
    throw new Error(`Missing element: ${selector}`);
  }

  return element;
}
describe("EventDetailPage", () => {
  it("renders the title, subtitle, venue signature, and doors/age line", () => {
    renderDetail();

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(eventDetail.title);

    const summary = scope('[data-slot="event-detail-summary"]');

    expect(within(summary).getByText(eventDetail.subtitle as string)).toBeTruthy();
    expect(within(summary).getByText(DETAIL_DATE)).toBeTruthy();
    expect(within(summary).getByText("Meridian Theatre")).toBeTruthy();
    expect(within(summary).getByText("Washington, DC")).toBeTruthy();
    expect(within(summary).getByText("Doors 7:00 PM. 21+.")).toBeTruthy();
  });
  it("renders the Home, category, and current-title breadcrumb", () => {
    renderDetail();

    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });

    expect(within(nav).getByRole("link", { name: "Home" }).getAttribute("href")).toBe(routes.home);
    expect(within(nav).getByRole("link", { name: "Concerts" }).getAttribute("href")).toBe(
      categoryHref("concerts"),
    );

    const current = within(nav).getByText(eventDetail.title);

    expect(current.getAttribute("aria-current")).toBe("page");
  });

  it("splits About copy on blank lines into separate paragraphs", () => {
    renderDetail();

    const about = scope('[data-slot="event-detail-about"]');
    const paragraphs = Array.from(about.querySelectorAll("p"));

    expect(within(about).getByRole("heading", { name: "About this show" })).toBeTruthy();
    expect(paragraphs).toHaveLength(2);
    expect(paragraphs[0]?.textContent).toContain("Mira Sol brings the Night Bloom Tour");
    expect(paragraphs[1]?.textContent).toContain("The set runs two hours");
  });
  it("renders section rows with total prices and availability states", () => {
    renderDetail();

    const sections = scope('[data-slot="event-detail-sections"]');
    const rows = Array.from(sections.querySelectorAll("tbody tr"));

    expect(rows).toHaveLength(3);

    expect(
      within(rows[0] as HTMLElement).getByRole("rowheader", { name: "Orchestra" }),
    ).toBeTruthy();
    expect(within(rows[0] as HTMLElement).getByText("Available")).toBeTruthy();
    expect(within(rows[0] as HTMLElement).getByText("\u002464")).toBeTruthy();

    expect(
      within(rows[1] as HTMLElement).getByRole("rowheader", { name: "Mezzanine" }),
    ).toBeTruthy();
    expect(within(rows[1] as HTMLElement).getByText("\u002452")).toBeTruthy();
    expect(within(rows[1] as HTMLElement).getByText("12 left")).toBeTruthy();

    expect(within(rows[2] as HTMLElement).getByRole("rowheader", { name: "Balcony" })).toBeTruthy();
    expect(within(rows[2] as HTMLElement).getByText("\u2014")).toBeTruthy();
    expect(
      within(rows[2] as HTMLElement).getByText("Sold out", {
        selector: '[data-slot="status-label"]',
      }),
    ).toBeTruthy();
    expect(
      (
        within(rows[2] as HTMLElement).getByRole("button", {
          name: "Sold out",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
    expect(within(sections).getByText(FEE_SENTENCE)).toBeTruthy();
  });

  it("renders the venue, map, transit, accessibility, and capacity facts", () => {
    renderDetail();

    const facts = scope('[data-slot="event-detail-facts"]');
    const directions = within(facts).getByRole("link", { name: "Get directions" });

    expect(directions.getAttribute("href")).toBe(eventDetail.venue.mapUrl);
    expect(directions.getAttribute("target")).toBe("_blank");
    expect(within(facts).getByText(eventDetail.venue.transitNote as string)).toBeTruthy();
    expect(within(facts).getByText(eventDetail.venue.accessibilityContact as string)).toBeTruthy();
    expect(within(facts).getByText("1,200")).toBeTruthy();
  });

  it("omits optional venue facts when the DTO does not publish them", () => {
    renderDetail({
      venue: {
        mapUrl: undefined,
        transitNote: undefined,
        accessibilityContact: undefined,
        capacity: undefined,
      },
    });

    const facts = scope('[data-slot="event-detail-facts"]');

    expect(within(facts).queryByRole("link", { name: "Get directions" })).toBeNull();
    expect(within(facts).queryByText("Transit")).toBeNull();
    expect(within(facts).queryByText("Accessibility")).toBeNull();
    expect(within(facts).queryByText("Capacity")).toBeNull();
    expect(within(facts).getByText("Address")).toBeTruthy();
  });

  it("renders both the inline and bar CTAs for an on-sale event", () => {
    renderDetail();

    const inline = scope('[data-slot="event-detail-cta"]');
    const bar = scope('[data-slot="event-detail-bar-cta"]');

    expect(within(inline).getByRole("button", { name: "Find seats" })).toBeTruthy();
    expect(within(bar).getByRole("button", { name: "Find seats" })).toBeTruthy();
    expect(within(bar).getByText("\u002464")).toBeTruthy();
  });

  it("omits About when the description is blank", () => {
    renderDetail({ description: "   \n\n  " });

    expect(document.querySelector('[data-slot="event-detail-about"]')).toBeNull();
  });
});

describe("EventDetailPage lifecycle and availability states", () => {
  it("shows Join waitlist for a sold out event without alert or signal styling", () => {
    renderDetail({
      ticketing: { availability: "sold_out", waitlistEnabled: true },
    });

    const summary = scope('[data-slot="event-detail-summary"]');
    const soldOut = within(summary).getByText("Sold out");

    expect(soldOut.className).toContain("text-slate");
    expect(soldOut.className).not.toContain("text-signal");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getAllByRole("button", { name: "Join waitlist" })).toHaveLength(3);
  });

  it("renders no purchase CTA for a sold out event without a waitlist", () => {
    renderDetail({
      ticketing: { availability: "sold_out", waitlistEnabled: false },
    });

    expect(document.querySelector('[data-slot="event-detail-cta"]')).toBeNull();
    expect(document.querySelector('[data-slot="event-detail-bar-cta"]')).toBeNull();
    expect(screen.queryByRole("button", { name: "Join waitlist" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Find seats" })).toBeNull();
  });
  it.each([
    ["cancelled", "This event has been cancelled."],
    ["postponed", "This event has been postponed."],
  ] as const)(
    "shows a role=alert notice and no purchase CTA for a %s event",
    (eventLifecycle, noticeTitle) => {
      renderDetail({ eventLifecycle, statusNotice: "Please check back for updates." });

      const alert = screen.getByRole("alert");

      expect(within(alert).getByText(noticeTitle)).toBeTruthy();
      expect(within(alert).getByText("Please check back for updates.")).toBeTruthy();

      expect(document.querySelector('[data-slot="event-detail-cta"]')).toBeNull();
      expect(document.querySelector('[data-slot="event-detail-bar-cta"]')).toBeNull();
      expect(screen.queryByRole("button", { name: "Find seats" })).toBeNull();
      expect(screen.queryByRole("button", { name: "Join waitlist" })).toBeNull();
      expect(screen.queryByRole("button", { name: "Set reminder" })).toBeNull();
    },
  );

  it.each([
    ["cancelled", "All ticket purchases are refunded in full to the original payment method."],
    ["postponed", "Tickets already purchased remain valid for the new date, or can be refunded."],
  ] as const)(
    "uses the lifecycle default notice for %s without a statusNotice",
    (eventLifecycle, explanation) => {
      renderDetail({ eventLifecycle });

      expect(within(screen.getByRole("alert")).getByText(explanation)).toBeTruthy();
    },
  );
  it("shows the on-sale stamp and Set reminder for a not-available event with reminders", () => {
    renderDetail({
      ticketing: {
        availability: "not_available",
        reminderEnabled: true,
        onSaleAt: "2027-02-01T10:00:00-05:00",
        startingPriceMinor: undefined,
      },
    });

    expect(screen.getByText("On sale Feb 1, 10:00 AM ET")).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "Set reminder" })).toHaveLength(2);
    expect(document.querySelector('[data-slot="from-price"]')).toBeNull();
  });

  it("shows the ended sentence for an ended event", () => {
    renderDetail({ eventLifecycle: "ended" });

    expect(screen.getByText("This event has ended.")).toBeTruthy();
  });

  it("omits the from-price when the DTO has no starting price", () => {
    renderDetail({ ticketing: { startingPriceMinor: undefined } });

    expect(document.querySelector('[data-slot="from-price"]')).toBeNull();
    expect(screen.getAllByRole("button", { name: "Find seats" })).toHaveLength(2);
  });
});
