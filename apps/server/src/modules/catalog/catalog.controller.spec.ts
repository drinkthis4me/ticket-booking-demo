import type { eventCatalogDto } from "@ticket-booking/types";
import { describe, expect, it, vi } from "vitest";
import { CatalogController } from "./catalog.controller";
import type { CatalogService } from "./catalog.service";

describe("CatalogController.getHomeCatalog", () => {
  it("delegates to the catalog service and returns its catalog", async () => {
    const catalog: eventCatalogDto = {
      categories: [{ slug: "concerts", name: "Concerts", eventCount: 4 }],
      featuredEvent: null,
      events: [],
      announcements: [],
    };
    const catalogService = { getHomeCatalog: vi.fn().mockResolvedValue(catalog) };
    const controller = new CatalogController(catalogService as unknown as CatalogService);

    await expect(controller.getHomeCatalog()).resolves.toBe(catalog);
    expect(catalogService.getHomeCatalog).toHaveBeenCalledTimes(1);
    expect(catalogService.getHomeCatalog).toHaveBeenCalledWith();
  });

  it("propagates service failures to the caller", async () => {
    const failure = new Error("catalog unavailable");
    const catalogService = { getHomeCatalog: vi.fn().mockRejectedValue(failure) };
    const controller = new CatalogController(catalogService as unknown as CatalogService);

    await expect(controller.getHomeCatalog()).rejects.toBe(failure);
    expect(catalogService.getHomeCatalog).toHaveBeenCalledTimes(1);
  });
});
