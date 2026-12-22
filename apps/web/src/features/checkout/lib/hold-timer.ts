export const HOLD_WARNING_MS = 2 * 60 * 1000;
export const HOLD_ANNOUNCE_POINTS_MS = [
  5 * 60 * 1000,
  2 * 60 * 1000,
  60 * 1000,
  30 * 1000,
] as const;

export function remainingHoldMs(expiresAt: string, serverNow: string, nowMs = Date.now()) {
  const expiresMs = new Date(expiresAt).getTime();
  const serverNowMs = new Date(serverNow).getTime();
  if (!Number.isFinite(expiresMs) || !Number.isFinite(serverNowMs)) return 0;
  const elapsedSinceServerNow = nowMs - serverNowMs;
  return Math.max(0, expiresMs - (serverNowMs + elapsedSinceServerNow));
}

export function formatHoldCountdown(remainingMs: number) {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function isHoldWarning(remainingMs: number) {
  return remainingMs > 0 && remainingMs <= HOLD_WARNING_MS;
}

export function nextAnnouncePointMs(remainingMs: number) {
  return (
    HOLD_ANNOUNCE_POINTS_MS.find((point) => remainingMs <= point && remainingMs > point - 1000) ??
    null
  );
}
