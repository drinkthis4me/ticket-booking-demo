"use client";

import { useEffect } from "react";

import { removePageMarkerFromCurrentUrl } from "../lib/browse-url";

/** Makes every hard navigation start at page 1, then cleans the URL in place. */
export function BrowseUrlSync() {
  useEffect(() => {
    removePageMarkerFromCurrentUrl();
  }, []);

  return null;
}
