import { useCallback, useEffect, useState } from "react";

interface UseCountDownOptions {
  expiresAt?: number; // Epoch milliseconds (e.g., from server)
  autoStart?: boolean;
}

function getRemainingSeconds(targetTimeMs: number, nowMs: number): number | null {
  const left = Math.ceil((targetTimeMs - nowMs) / 1000);
  return left > 0 ? left : null;
}

export function useCountDown(options: UseCountDownOptions = {}) {
  const { expiresAt, autoStart = false } = options;

  const [manualEndTime, setManualEndTime] = useState<number | null>(null);
  const [now, setNow] = useState<number | null>(null);

  const activeEndTime =
    manualEndTime !== null
      ? manualEndTime
      : autoStart && expiresAt !== undefined
        ? expiresAt
        : null;

  const remaining =
    activeEndTime !== null && now !== null ? getRemainingSeconds(activeEndTime, now) : null;

  const start = useCallback((seconds: number) => {
    const currentNow = Date.now();
    setNow(currentNow);
    setManualEndTime(seconds > 0 ? currentNow + seconds * 1000 : null);
  }, []);

  const startAt = useCallback((targetTimestampMs: number) => {
    const currentNow = Date.now();
    setNow(currentNow);
    setManualEndTime(
      getRemainingSeconds(targetTimestampMs, currentNow) !== null ? targetTimestampMs : null,
    );
  }, []);

  const reset = useCallback(() => {
    setManualEndTime(null);
  }, []);

  useEffect(() => {
    if (activeEndTime === null) {
      return;
    }

    const interval = setInterval(() => {
      setNow(Date.now());
    }, 250);

    return () => clearInterval(interval);
  }, [activeEndTime]);

  return {
    remaining,
    isRunning: remaining !== null,
    start,
    startAt,
    reset,
  };
}
