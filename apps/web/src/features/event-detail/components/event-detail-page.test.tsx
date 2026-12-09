import { act, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { categoryHref, eventSeatsHref, routes } from "@/lib/routes";
import {
  eventDetail,
  eventDetailSections,
  makeEventDetail,
  makeEventSection,
  type EventDetailOverrides,
} from "@/test/fixtures/event-detail";

import { EventDetailPage } from "./event-detail-page";
import { EventDetailSections } from "./event-detail-sections";

const DETAIL_DATE = "Saturday, March 13, 2027, 8:00 PM ET";
const FEE_SENTENCE =
  "Face value, service fee, and facility fee are itemized in checkout. The price shown here is the total.";
const NOW = new Date("2027-03-01T12:00:00-05:00");

const { loadCurrentDateMock, loadEventInventoryMock } = vi.hoisted(() => ({
  loadCurrentDateMock: vi.fn(),
  loadEventInventoryMock: vi.fn(),
}));

vi.mock("@/lib/date/current-date-loader", () => ({ loadCurrentDate: loadCurrentDateMock }));
vi.mock("../lib/load-event-inventory", () => ({ loadEventInventory: loadEventInventoryMock }));

// React 19 flags async Server Components in RTL's client renderer.
vi.mock("./event-detail-cta", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./event-detail-cta")>();
  const { use } = await import("react");

  return {
    ...actual,
    EventDetailCta: (props: any) => {
      const content = (actual.EventDetailCta as any)(props);
      void content.catch(() => undefined);
      return use(content);
    },
    EventDetailBarCta: (props: any) => {
      const content = (actual.EventDetailBarCta as any)(props);
      void content.catch(() => undefined);
      return use(content);
    },
  };
});

function availableInventoryResult(eventId = eventDetail.id) {
  return {
    status: "ready" as const,
    data: {
      eventId,
      currencyCode: "USD",
      sections: [makeEventSection(0, { availability: "available" as const })],
      asOf: "2027-03-01T12:00:00Z",
    },
  };
}

async function renderDetail(overrides: EventDetailOverrides = {}) {
  let result!: ReturnType<typeof render>;
  await act(async () => {
    result = render(<EventDetailPage event={makeEventDetail(overrides)} />);
  });
  return result;
}

async function renderDetailWithSections(overrides: EventDetailOverrides = {}) {
  const event = makeEventDetail(overrides);
  let result!: ReturnType<typeof render>;

  await act(async () => {
    result = render(
      <EventDetailPage
        event={event}
        sections={
          <EventDetailSections
            sections={eventDetailSections}
            currencyCode={event.ticketing.currencyCode}
          />
        }
      />,
    );
  });

  return result;
}

function scope(selector: string): HTMLElement {
  const element = document.querySelector(selector);

  if (!(element instanceof HTMLElement)) {
    throw new Error(`Missing element: ${selector}`);
  }

  return element;
}

describe("EventDetailPage", () => {
  beforeEach(() => {
    loadCurrentDateMock.mockReset();
    loadEventInventoryMock.mockReset();
    loadCurrentDateMock.mockResolvedValue(NOW);
    loadEventInventoryMock.mockResolvedValue(availableInventoryResult());
  });

  it("renders the title, subtitle, venue signature, and doors/age line", async () => {
    await renderDetail();

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(eventDetail.title);

    const summary = scope('[data-slot="event-detail-summary"]');

    expect(within(summary).getByText(eventDetail.subtitle as string)).toBeTruthy();
    expect(within(summary).getByText(DETAIL_DATE)).toBeTruthy();
    expect(within(summary).getByText("Meridian Theatre")).toBeTruthy();
    expect(within(summary).getByText("Washington, DC")).toBeTruthy();
    expect(within(summary).getByText("Doors 7:00 PM. 21+.")).toBeTruthy();
  });

  it("renders the Home, category, and current-title breadcrumb", async () => {
    await renderDetail();

    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });

    expect(within(nav).getByRole("link", { name: "Home" }).getAttribute("href")).toBe(routes.home);
    expect(within(nav).getByRole("link", { name: "Concerts" }).getAttribute("href")).toBe(
      categoryHref("concerts"),
    );

    const current = within(nav).getByText(eventDetail.title);

    expect(current.getAttribute("aria-current")).toBe("page");
  });

  it("splits About copy on blank lines into separate paragraphs", async () => {
    await renderDetail();

    const about = scope('[data-slot="event-detail-about"]');
    const paragraphs = Array.from(about.querySelectorAll("p"));

    expect(within(about).getByRole("heading", { name: "About this show" })).toBeTruthy();
    expect(paragraphs).toHaveLength(2);
    expect(paragraphs[0]?.textContent).toContain("Mira Sol brings the Night Bloom Tour");
    expect(paragraphs[1]?.textContent).toContain("The set runs two hours");
  });

  it("renders the provided sections slot with prices and availability states", async () => {
    await renderDetailWithSections();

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

  it("renders the venue, map, transit, accessibility, and capacity facts", async () => {
    await renderDetail();

    const facts = scope('[data-slot="event-detail-facts"]');
    const directions = within(facts).getByRole("link", { name: "Get directions" });

    expect(directions.getAttribute("href")).toBe(eventDetail.venue.mapUrl);
    expect(directions.getAttribute("target")).toBe("_blank");
    expect(within(facts).getByText(eventDetail.venue.transitNote as string)).toBeTruthy();
    expect(within(facts).getByText(eventDetail.venue.accessibilityContact as string)).toBeTruthy();
    expect(within(facts).getByText("1,200")).toBeTruthy();
  });

  it("omits optional venue facts when the DTO does not publish them", async () => {
    await renderDetail({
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

  it("renders both the inline and bar CTAs for an active event with no reminder", async () => {
    await renderDetail();

    const inline = scope('[data-slot="event-detail-cta"]');
    const bar = scope('[data-slot="event-detail-bar-cta"]');
    const seatsHref = eventSeatsHref(eventDetail.slug, eventDetail.id);

    expect(within(inline).getByRole("link", { name: "Find seats" }).getAttribute("href")).toBe(
      seatsHref,
    );
    expect(within(bar).getByRole("link", { name: "Find seats" }).getAttribute("href")).toBe(
      seatsHref,
    );
    expect(within(bar).getByText("\u002464")).toBeTruthy();
  });

  it("omits About when the description is blank", async () => {
    await renderDetail({ description: "   \n\n  " });

    expect(document.querySelector('[data-slot="event-detail-about"]')).toBeNull();
  });
});

describe("EventDetailPage lifecycle and ticketing states", () => {
  beforeEach(() => {
    loadCurrentDateMock.mockReset();
    loadEventInventoryMock.mockReset();
    loadCurrentDateMock.mockResolvedValue(NOW);
    loadEventInventoryMock.mockResolvedValue(availableInventoryResult());
  });

  it.each([
    ["cancelled", "This event has been cancelled."],
    ["postponed", "This event has been postponed."],
  ] as const)(
    "shows a role=alert notice and no purchase CTA for a %s event",
    async (eventLifecycle, noticeTitle) => {
      await renderDetail({ eventLifecycle, statusNotice: "Please check back for updates." });

      const alert = screen.getByRole("alert");

      expect(within(alert).getByText(noticeTitle)).toBeTruthy();
      expect(within(alert).getByText("Please check back for updates.")).toBeTruthy();

      expect(document.querySelector('[data-slot="event-detail-cta"]')).toBeNull();
      expect(document.querySelector('[data-slot="event-detail-bar-cta"]')).toBeNull();
      expect(screen.queryByRole("link", { name: "Find seats" })).toBeNull();
      expect(screen.queryByRole("button", { name: "Join waitlist" })).toBeNull();
      expect(screen.queryByRole("button", { name: "Set reminder" })).toBeNull();
    },
  );

  it.each([
    ["cancelled", "All ticket purchases are refunded in full to the original payment method."],
    ["postponed", "Tickets already purchased remain valid for the new date, or can be refunded."],
  ] as const)(
    "uses the lifecycle default notice for %s without a statusNotice",
    async (eventLifecycle, explanation) => {
      await renderDetail({ eventLifecycle });

      expect(within(screen.getByRole("alert")).getByText(explanation)).toBeTruthy();
    },
  );

  it("shows Find seats for an active upcoming event and no on-sale reminder line", async () => {
    await renderDetail({
      eventLifecycle: "upcoming",
      ticketing: {
        onSaleAt: "2027-02-01T10:00:00-05:00",
        startingPriceMinor: undefined,
      },
    });

    expect(screen.queryByText(/On sale/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Set reminder" })).toBeNull();
    expect(screen.getAllByRole("link", { name: "Find seats" })).toHaveLength(2);
    expect(document.querySelector('[data-slot="from-price"]')).toBeNull();
  });

  it("shows the ended sentence and no purchase CTA for an ended event", async () => {
    await renderDetail({ eventLifecycle: "ended" });

    expect(screen.getByText("This event has ended.")).toBeTruthy();
    expect(document.querySelector('[data-slot="event-detail-cta"]')).toBeNull();
    expect(document.querySelector('[data-slot="event-detail-bar-cta"]')).toBeNull();
  });

  it("omits the from-price when the DTO has no starting price", async () => {
    await renderDetail({ ticketing: { startingPriceMinor: undefined } });

    expect(document.querySelector('[data-slot="from-price"]')).toBeNull();
    expect(screen.getAllByRole("link", { name: "Find seats" })).toHaveLength(2);
  });

  it("does not show an on-sale stamp", async () => {
    await renderDetail({ ticketing: { onSaleAt: "2027-02-01T10:00:00-05:00" } });

    expect(screen.queryByText(/On sale/)).toBeNull();
    expect(screen.getAllByRole("link", { name: "Find seats" })).toHaveLength(2);
  });

  it("shows disabled Sold out in both CTAs when inventory is fully sold out and keeps from-price", async () => {
    loadEventInventoryMock.mockResolvedValue({
      status: "ready",
      data: {
        eventId: eventDetail.id,
        currencyCode: "USD",
        sections: [
          makeEventSection(0, { availability: "sold_out" }),
          makeEventSection(1, { availability: "sold_out" }),
        ],
        asOf: "2027-03-01T12:00:00Z",
      },
    });

    await renderDetail();

    const inline = scope('[data-slot="event-detail-cta"]');
    const bar = scope('[data-slot="event-detail-bar-cta"]');

    expect(
      (within(inline).getByRole("button", { name: "Sold out" }) as HTMLButtonElement).disabled,
    ).toBe(true);
    expect(
      (within(bar).getByRole("button", { name: "Sold out" }) as HTMLButtonElement).disabled,
    ).toBe(true);
    expect(screen.queryByRole("link", { name: "Find seats" })).toBeNull();
    expect(within(inline).getByText("\u002464")).toBeTruthy();
    expect(within(bar).getByText("\u002464")).toBeTruthy();
  });

  it("shows disabled Not on sale yet when now is before onSaleAt", async () => {
    loadCurrentDateMock.mockResolvedValue(new Date("2027-01-15T12:00:00-05:00"));

    await renderDetail({
      ticketing: { onSaleAt: "2027-02-01T10:00:00-05:00" },
    });

    const inline = scope('[data-slot="event-detail-cta"]');
    const bar = scope('[data-slot="event-detail-bar-cta"]');

    expect(
      (within(inline).getByRole("button", { name: "Not on sale yet" }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
    expect(
      (within(bar).getByRole("button", { name: "Not on sale yet" }) as HTMLButtonElement).disabled,
    ).toBe(true);
    expect(screen.queryByRole("link", { name: "Find seats" })).toBeNull();
    expect(within(inline).getByText("\u002464")).toBeTruthy();
  });

  it("shows disabled Sales closed when now is after salesEndAt", async () => {
    await renderDetail({
      ticketing: { salesEndAt: "2027-02-15T10:00:00-05:00" },
    });

    const inline = scope('[data-slot="event-detail-cta"]');
    const bar = scope('[data-slot="event-detail-bar-cta"]');

    expect(
      (within(inline).getByRole("button", { name: "Sales closed" }) as HTMLButtonElement).disabled,
    ).toBe(true);
    expect(
      (within(bar).getByRole("button", { name: "Sales closed" }) as HTMLButtonElement).disabled,
    ).toBe(true);
    expect(screen.queryByRole("link", { name: "Find seats" })).toBeNull();
  });

  it("shows Find seats when inventory load fails (non-blocking)", async () => {
    loadEventInventoryMock.mockResolvedValue({
      status: "error",
      message: "Failed to fetch event inventory.",
    });

    await renderDetail();

    expect(screen.getAllByRole("link", { name: "Find seats" })).toHaveLength(2);
    expect(screen.queryByRole("button", { name: "Sold out" })).toBeNull();
  });
});
