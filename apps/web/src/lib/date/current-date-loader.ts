import "server-only";
import { cacheLife, cacheTag } from "next/cache";

/**
 * Stable display reference date, refreshed on its own schedule so relative
 * date formatting does not inherit a data loader's cache lifetime.
 */
export async function loadCurrentDate(): Promise<Date> {
  "use cache";
  cacheLife("minutes");
  cacheTag("timestamp-now");

  return new Date();
}
