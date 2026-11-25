import "server-only";
import { eventCatalogSchema, type EventCatalogDto } from "@ticket-booking/types";
import { cacheLife, cacheTag } from "next/cache";
import { FetchError } from "ofetch";

import { catalogRequest } from "@/lib/api/catalog-http";

export type CatalogResult =
  | { status: "ready"; data: EventCatalogDto }
  | { status: "unavailable"; message: string };

function isCatalogFetchFailure(err: unknown): boolean {
  if (!(err instanceof FetchError)) {
    return false;
  }

  const status = err.response?.status;

  return status === undefined || status >= 500;
}

/**
 * Curated homepage catalog. Successful, schema-valid DTOs are cached for hours
 * and tagged. Expected API failures return a short-lived unavailable result so
 * they cannot fail a cold prerender; the error state never joins the long-lived
 * catalog cache. Unexpected errors still rethrow.
 */
export async function loadHomeCatalog(): Promise<CatalogResult> {
  "use cache";

  try {
    cacheLife("hours");
    cacheTag("home-catalog");

    const response = await catalogRequest<EventCatalogDto>("/catalog");

    return { status: "ready", data: eventCatalogSchema.parse(response) };
  } catch (err) {
    if (!isCatalogFetchFailure(err)) {
      throw err;
    }

    console.error("[loadHomeCatalog] Failed to load home catalog.");
    cacheLife("seconds");

    return {
      status: "unavailable",
      message: "Catalog is temporarily unavailable.",
    };
  }
}

/**
 * Stable reference date for catalog labels, refreshed on its own schedule so
 * date formatting does not inherit the catalog's cache lifetime.
 */
export async function loadCatalogNow(): Promise<Date> {
  "use cache";
  cacheLife("minutes");

  return new Date();
}
