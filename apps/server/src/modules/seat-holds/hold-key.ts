export const HOLD_KEY_PREFIX = "ticket:hold";

export function holdKey(eventId: string, eventSeatId: string): string {
  return `${HOLD_KEY_PREFIX}:{${eventId}}:${eventSeatId}`;
}
