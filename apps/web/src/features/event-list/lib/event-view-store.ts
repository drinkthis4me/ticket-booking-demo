"use client";

import { useSyncExternalStore } from "react";

export type EventView = "list" | "cards";

const STORAGE_KEY = "browse-event-view";
const SERVER_VIEW: EventView = "list";

let currentView: EventView = SERVER_VIEW;
let clientSnapshotReady = false;
const listeners = new Set<() => void>();

function isEventView(value: string | null): value is EventView {
  return value === "list" || value === "cards";
}

function readClientView(): EventView {
  if (!clientSnapshotReady) {
    clientSnapshotReady = true;

    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (isEventView(stored)) currentView = stored;
    } catch {
      // Storage can be disabled; the in-memory default is still usable.
    }
  }

  return currentView;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): EventView {
  return readClientView();
}

function getServerSnapshot(): EventView {
  return SERVER_VIEW;
}

function setView(view: EventView): void {
  if (currentView === view) return;

  currentView = view;

  try {
    window.localStorage.setItem(STORAGE_KEY, view);
  } catch {
    // Ignore storage failures; the view still updates for this session.
  }

  for (const listener of listeners) {
    listener();
  }
}

export const eventViewStore = {
  subscribe,
  getSnapshot,
  getServerSnapshot,
  setView,
};

export function useEventView(): EventView {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
