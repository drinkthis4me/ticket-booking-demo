import { ProblemException } from "@/common/problem/problem.exception";
import type { RedisService } from "@/core/redis/redis.service";
import { INTERNAL_ERROR_CODE } from "@ticket-booking/types";
import { describe, expect, it, vi } from "vitest";
import { holdKey } from "./hold-key";
import { SeatLockService } from "./seat-lock.service";

const EVENT_ID = "11111111-1111-4111-8111-111111111111";
const HOLD_ID = "22222222-2222-4222-8222-222222222222";
const SEAT_1 = "33333333-3333-4333-8333-333333333333";
const SEAT_2 = "44444444-4444-4444-8444-444444444444";

type MockRedis = {
  client: {
    eval: ReturnType<typeof vi.fn>;
    mget: ReturnType<typeof vi.fn>;
  };
};

function createMocks(): { redis: MockRedis; service: SeatLockService } {
  const redis: MockRedis = {
    client: {
      eval: vi.fn(),
      mget: vi.fn(),
    },
  };

  return {
    redis,
    service: new SeatLockService(redis as unknown as RedisService),
  };
}

async function expectProblem(
  promise: Promise<unknown>,
  status: number,
  code: string,
): Promise<ProblemException> {
  const error = await promise.catch((e: unknown) => e);
  expect(error).toBeInstanceOf(ProblemException);
  const problem = (error as ProblemException).problem;
  expect(problem.status).toBe(status);
  expect(problem.code).toBe(code);
  return error as ProblemException;
}

describe("SeatLockService.acquireSeats", () => {
  it("acquires locks atomically via Lua and returns acquired", async () => {
    const { redis, service } = createMocks();
    redis.client.eval.mockResolvedValue(1);

    const result = await service.acquireSeats(EVENT_ID, [SEAT_1, SEAT_2], HOLD_ID, 600);

    expect(result).toBe("acquired");
    expect(redis.client.eval).toHaveBeenCalledTimes(1);
    const [script, keyCount, ...rest] = redis.client.eval.mock.calls[0] as unknown[];
    expect(typeof script).toBe("string");
    expect(script as string).toContain('redis.call("SET"');
    expect(keyCount).toBe(2);
    expect(rest).toEqual([holdKey(EVENT_ID, SEAT_1), holdKey(EVENT_ID, SEAT_2), HOLD_ID, "600"]);
  });

  it("returns conflict when Lua reports an existing lock", async () => {
    const { redis, service } = createMocks();
    redis.client.eval.mockResolvedValue(0);

    const result = await service.acquireSeats(EVENT_ID, [SEAT_1], HOLD_ID, 600);

    expect(result).toBe("conflict");
  });

  it("throws 400 INVALID_HOLD_REQUEST when no seats are provided", async () => {
    const { redis, service } = createMocks();

    const error = await expectProblem(
      service.acquireSeats(EVENT_ID, [], HOLD_ID, 600),
      400,
      INTERNAL_ERROR_CODE.INVALID_HOLD_REQUEST,
    );

    expect(error.problem.detail).toBe("At least one seat is required.");
    expect(redis.client.eval).not.toHaveBeenCalled();
  });

  it("maps Redis errors to 503 HOLD_SERVICE_UNAVAILABLE", async () => {
    const { redis, service } = createMocks();
    redis.client.eval.mockRejectedValue(new Error("redis down"));

    const error = await expectProblem(
      service.acquireSeats(EVENT_ID, [SEAT_1], HOLD_ID, 600),
      503,
      INTERNAL_ERROR_CODE.HOLD_SERVICE_UNAVAILABLE,
    );

    expect(error.problem.detail).toBe("Seat hold service is temporarily unavailable.");
  });
});

describe("SeatLockService.releaseOwnedSeats", () => {
  it("returns 0 and does not call Redis when no seats are provided", async () => {
    const { redis, service } = createMocks();

    const result = await service.releaseOwnedSeats(EVENT_ID, [], HOLD_ID);

    expect(result).toBe(0);
    expect(redis.client.eval).not.toHaveBeenCalled();
  });

  it("releases only owned keys via compare-and-delete Lua", async () => {
    const { redis, service } = createMocks();
    redis.client.eval.mockResolvedValue(1);

    const result = await service.releaseOwnedSeats(EVENT_ID, [SEAT_1, SEAT_2], HOLD_ID);

    expect(result).toBe(1);
    expect(redis.client.eval).toHaveBeenCalledTimes(1);
    const [script, keyCount, ...rest] = redis.client.eval.mock.calls[0] as unknown[];
    expect(typeof script).toBe("string");
    expect(script as string).toContain('redis.call("GET"');
    expect(script as string).toContain('redis.call("DEL"');
    expect(keyCount).toBe(2);
    expect(rest).toEqual([holdKey(EVENT_ID, SEAT_1), holdKey(EVENT_ID, SEAT_2), HOLD_ID]);
  });

  it("coerces non-number Lua result to number", async () => {
    const { redis, service } = createMocks();
    redis.client.eval.mockResolvedValue("2");

    const result = await service.releaseOwnedSeats(EVENT_ID, [SEAT_1, SEAT_2], HOLD_ID);

    expect(result).toBe(2);
  });

  it("maps Redis errors to 503 HOLD_SERVICE_UNAVAILABLE", async () => {
    const { redis, service } = createMocks();
    redis.client.eval.mockRejectedValue(new Error("redis down"));

    const error = await expectProblem(
      service.releaseOwnedSeats(EVENT_ID, [SEAT_1], HOLD_ID),
      503,
      INTERNAL_ERROR_CODE.HOLD_SERVICE_UNAVAILABLE,
    );

    expect(error.problem.detail).toBe("Seat hold service is temporarily unavailable.");
  });
});

describe("SeatLockService.countOwnedLocks", () => {
  it("returns 0 and does not call Redis when no seats are provided", async () => {
    const { redis, service } = createMocks();

    const result = await service.countOwnedLocks(EVENT_ID, [], HOLD_ID);

    expect(result).toBe(0);
    expect(redis.client.mget).not.toHaveBeenCalled();
  });

  it("counts only keys whose value matches the hold id", async () => {
    const { redis, service } = createMocks();
    redis.client.mget.mockResolvedValue([HOLD_ID, "other-hold", null, HOLD_ID]);

    const result = await service.countOwnedLocks(
      EVENT_ID,
      [
        SEAT_1,
        SEAT_2,
        "55555555-5555-4555-8555-555555555555",
        "66666666-6666-4666-8666-666666666666",
      ],
      HOLD_ID,
    );

    expect(result).toBe(2);
    expect(redis.client.mget).toHaveBeenCalledTimes(1);
    expect(redis.client.mget).toHaveBeenCalledWith(
      holdKey(EVENT_ID, SEAT_1),
      holdKey(EVENT_ID, SEAT_2),
      holdKey(EVENT_ID, "55555555-5555-4555-8555-555555555555"),
      holdKey(EVENT_ID, "66666666-6666-4666-8666-666666666666"),
    );
  });

  it("maps Redis errors to 503 HOLD_SERVICE_UNAVAILABLE", async () => {
    const { redis, service } = createMocks();
    redis.client.mget.mockRejectedValue(new Error("redis down"));

    const error = await expectProblem(
      service.countOwnedLocks(EVENT_ID, [SEAT_1], HOLD_ID),
      503,
      INTERNAL_ERROR_CODE.HOLD_SERVICE_UNAVAILABLE,
    );

    expect(error.problem.detail).toBe("Seat hold service is temporarily unavailable.");
  });
});

describe("SeatLockService.getHeldSeatIds", () => {
  it("returns empty set and does NOT call redis when eventSeatIds is empty", async () => {
    const { redis, service } = createMocks();

    const result = await service.getHeldSeatIds(EVENT_ID, []);

    expect(result).toEqual(new Set());
    expect(redis.client.mget).not.toHaveBeenCalled();
  });

  it("builds correct hold keys and calls redis.client.mget once with them", async () => {
    const { redis, service } = createMocks();
    const seatIds = ["seat-1", "seat-2"];
    redis.client.mget.mockResolvedValue([null, null]);

    await service.getHeldSeatIds(EVENT_ID, seatIds);

    expect(redis.client.mget).toHaveBeenCalledTimes(1);
    expect(redis.client.mget).toHaveBeenCalledWith(
      holdKey(EVENT_ID, "seat-1"),
      holdKey(EVENT_ID, "seat-2"),
    );
    expect(redis.client.mget).toHaveBeenCalledWith(
      `ticket:hold:{${EVENT_ID}}:seat-1`,
      `ticket:hold:{${EVENT_ID}}:seat-2`,
    );
  });

  it("returns only IDs whose mget value is non-null (held)", async () => {
    const { redis, service } = createMocks();
    redis.client.mget.mockResolvedValue(["1", null, "held-value"]);

    const result = await service.getHeldSeatIds(EVENT_ID, ["seat-1", "seat-2", "seat-3"]);

    expect(result).toEqual(new Set(["seat-1", "seat-3"]));
    expect(result.has("seat-1")).toBe(true);
    expect(result.has("seat-2")).toBe(false);
    expect(result.has("seat-3")).toBe(true);
  });

  it("throws ProblemException 503 SERVICE_UNAVAILABLE when redis mget rejects", async () => {
    const { redis, service } = createMocks();
    redis.client.mget.mockRejectedValue(new Error("redis down"));

    const error = await expectProblem(
      service.getHeldSeatIds(EVENT_ID, ["seat-1"]),
      503,
      INTERNAL_ERROR_CODE.SERVICE_UNAVAILABLE,
    );

    expect(error.problem.detail).toBe("Seat availability is temporarily unavailable.");
  });
});
