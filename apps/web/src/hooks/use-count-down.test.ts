import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCountDown } from "./use-count-down";

describe("useCountDown", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-22T20:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("starts idle with null remaining and `isRunning` false", () => {
    const { result } = renderHook(() => useCountDown());

    expect(result.current.remaining).toBeNull();
    expect(result.current.isRunning).toBe(false);
  });

  it("counts down when started with a duration in seconds and clears on expiry", () => {
    const { result } = renderHook(() => useCountDown());

    act(() => {
      result.current.start(3);
    });

    // Advance past first 250ms interval tick so `now` is populated
    act(() => {
      vi.advanceTimersByTime(250);
    });

    expect(result.current.isRunning).toBe(true);
    expect(result.current.remaining).toBe(3);

    // Advance 1 more second (1250ms total)
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current.remaining).toBe(2);

    // Advance past remaining 2 seconds to expiry
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(result.current.remaining).toBeNull();
    expect(result.current.isRunning).toBe(false);
  });

  it("ignores non-positive durations in `start()`", () => {
    const { result } = renderHook(() => useCountDown());

    act(() => {
      result.current.start(0);
    });
    expect(result.current.remaining).toBeNull();
    expect(result.current.isRunning).toBe(false);

    act(() => {
      result.current.start(-5);
    });
    expect(result.current.remaining).toBeNull();
    expect(result.current.isRunning).toBe(false);
  });

  it("counts down from a target timestamp with `startAt()`", () => {
    const { result } = renderHook(() => useCountDown());
    const targetMs = Date.now() + 10_000; // 10 seconds ahead

    act(() => {
      result.current.startAt(targetMs);
      vi.advanceTimersByTime(250);
    });

    expect(result.current.isRunning).toBe(true);
    expect(result.current.remaining).toBe(10);

    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(result.current.remaining).toBe(6);
  });

  it("does not start when `startAt()` is given a past timestamp", () => {
    const { result } = renderHook(() => useCountDown());

    act(() => {
      result.current.startAt(Date.now() - 1000);
      vi.advanceTimersByTime(250);
    });

    expect(result.current.remaining).toBeNull();
    expect(result.current.isRunning).toBe(false);
  });

  it("resets an active countdown immediately", () => {
    const { result } = renderHook(() => useCountDown());

    act(() => {
      result.current.start(30);
      vi.advanceTimersByTime(250);
    });
    expect(result.current.isRunning).toBe(true);

    act(() => {
      result.current.reset();
    });
    expect(result.current.remaining).toBeNull();
    expect(result.current.isRunning).toBe(false);
  });

  it("auto-starts when `autoStart` and `expiresAt` are provided", () => {
    const expiresAt = Date.now() + 5_000;

    const { result } = renderHook(() => useCountDown({ expiresAt, autoStart: true }));

    act(() => {
      vi.advanceTimersByTime(250);
    });

    expect(result.current.isRunning).toBe(true);
    expect(result.current.remaining).toBe(5);
  });
});
