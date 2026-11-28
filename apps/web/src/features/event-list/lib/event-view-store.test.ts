import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type EventViewStore = (typeof import("./event-view-store"))["eventViewStore"];

type StoreCase = "server" | "client" | "invalid" | "blocked" | "set" | "blocked-write";

async function freshStore(caseName: StoreCase): Promise<EventViewStore> {
  // Query suffixes give Vite fresh module instances without resetting React.
  switch (caseName) {
    case "server":
      // @ts-expect-error -- Vite resolves query-suffixed TS imports at runtime.
      return (await import("./event-view-store?case=server")).eventViewStore;
    case "client":
      // @ts-expect-error -- Vite resolves query-suffixed TS imports at runtime.
      return (await import("./event-view-store?case=client")).eventViewStore;
    case "invalid":
      // @ts-expect-error -- Vite resolves query-suffixed TS imports at runtime.
      return (await import("./event-view-store?case=invalid")).eventViewStore;
    case "blocked":
      // @ts-expect-error -- Vite resolves query-suffixed TS imports at runtime.
      return (await import("./event-view-store?case=blocked")).eventViewStore;
    case "set":
      // @ts-expect-error -- Vite resolves query-suffixed TS imports at runtime.
      return (await import("./event-view-store?case=set")).eventViewStore;
    case "blocked-write":
      // @ts-expect-error -- Vite resolves query-suffixed TS imports at runtime.
      return (await import("./event-view-store?case=blocked-write")).eventViewStore;
  }
}

describe("eventViewStore", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it("always reports the list view on the server", async () => {
    window.localStorage.setItem("browse-event-view", "cards");
    const store = await freshStore("server");

    expect(store.getServerSnapshot()).toBe("list");
  });

  it("reads a persisted client snapshot once", async () => {
    window.localStorage.setItem("browse-event-view", "cards");
    const store = await freshStore("client");

    expect(store.getSnapshot()).toBe("cards");
  });

  it("falls back to list for invalid or inaccessible storage", async () => {
    window.localStorage.setItem("browse-event-view", "grid");
    const invalidStore = await freshStore("invalid");

    expect(invalidStore.getSnapshot()).toBe("list");

    const getItem = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("storage disabled");
    });
    const blockedStore = await freshStore("blocked");

    expect(blockedStore.getSnapshot()).toBe("list");
    getItem.mockRestore();
  });

  it("persists view changes and notifies subscribers once per real change", async () => {
    const store = await freshStore("set");
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);

    store.setView("cards");

    expect(store.getSnapshot()).toBe("cards");
    expect(window.localStorage.getItem("browse-event-view")).toBe("cards");
    expect(listener).toHaveBeenCalledTimes(1);

    store.setView("cards");
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
    store.setView("list");
    expect(listener).toHaveBeenCalledTimes(1);
    expect(window.localStorage.getItem("browse-event-view")).toBe("list");
  });

  it("updates in memory even when storage writes fail", async () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("storage disabled");
    });
    const store = await freshStore("blocked-write");

    store.setView("cards");

    expect(store.getSnapshot()).toBe("cards");
    setItem.mockRestore();
  });
});
