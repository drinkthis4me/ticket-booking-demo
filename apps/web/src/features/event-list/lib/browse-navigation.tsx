"use client";

import { createContext, useCallback, useContext, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";

import type { BrowseQuery } from "./browse-query";
import { buildBrowseHref, type BrowseQueryChanges } from "./browse-url";

interface BrowseNavigationContextValue {
  query: BrowseQuery;
  changeQuery: (changes: BrowseQueryChanges) => void;
  navigationPending: boolean;
}

const BrowseNavigationContext = createContext<BrowseNavigationContextValue | null>(null);

interface BrowseNavigationProviderProps {
  query: BrowseQuery;
  children: ReactNode;
}

export function BrowseNavigationProvider({ query, children }: BrowseNavigationProviderProps) {
  const router = useRouter();
  const [navigationPending, startTransition] = useTransition();

  const changeQuery = useCallback(
    (changes: BrowseQueryChanges) => {
      const href = buildBrowseHref(query, changes);

      startTransition(() => {
        router.push(href);
      });
    },
    [query, router],
  );

  return (
    <BrowseNavigationContext.Provider value={{ query, changeQuery, navigationPending }}>
      {children}
    </BrowseNavigationContext.Provider>
  );
}

export function useBrowseNavigation(): BrowseNavigationContextValue {
  const value = useContext(BrowseNavigationContext);

  if (!value) {
    throw new Error("useBrowseNavigation must be used within BrowseNavigationProvider");
  }

  return value;
}
