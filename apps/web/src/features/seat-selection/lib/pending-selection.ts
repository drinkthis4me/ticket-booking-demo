export interface PendingSeatSelection {
  eventId: string;
  eventSeatIds: string[];
  createdAt: number;
  requestKey: string;
}

export function pendingSelectionKey(eventId: string) {
  return `pending-seat-selection:${eventId}`;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string" && item.length > 0);
}

export function readPendingSelection(eventId: string): PendingSeatSelection | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(pendingSelectionKey(eventId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return null;
    const value = parsed as Record<string, unknown>;
    if (value.eventId !== eventId) return null;
    if (!isStringArray(value.eventSeatIds) || value.eventSeatIds.length === 0) return null;
    if (typeof value.createdAt !== "number" || !Number.isFinite(value.createdAt)) return null;
    if (typeof value.requestKey !== "string" || value.requestKey.length === 0) return null;
    return {
      eventId,
      eventSeatIds: value.eventSeatIds,
      createdAt: value.createdAt,
      requestKey: value.requestKey,
    };
  } catch {
    return null;
  }
}

export function writePendingSelection(selection: PendingSeatSelection) {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(pendingSelectionKey(selection.eventId), JSON.stringify(selection));
}

export function clearPendingSelection(eventId: string) {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(pendingSelectionKey(eventId));
}

export function createRequestKey() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `hold_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}
