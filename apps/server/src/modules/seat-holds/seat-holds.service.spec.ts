import { ProblemException } from "@/common/problem/problem.exception";
import type { RedisService } from "@/core/redis/redis.service";
import { INTERNAL_ERROR_CODE } from "@ticket-booking/types";
import { describe, expect, it, vi } from "vitest";
import { holdKey } from "./hold-key";
import { SeatHoldsService } from "./seat-holds.service";

const EVENT_ID = "11111111-1111-4111-8111-111111111111";

type MockRedis = {
  client: { mget: ReturnType<typeof vi.fn> };
};

function createMocks(): { redis: MockRedis; service: SeatHoldsService } {
  const redis: MockRedis = {
    client: { mget: vi.fn() },
  };

  return {
    redis,
    service: new SeatHoldsService(redis as unknown as RedisService),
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

describe("SeatHoldsService.getHeldSeatIds", () => {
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
    expect(redis.client.mget).toHaveBeenCalledWith([
      holdKey(EVENT_ID, "seat-1"),
      holdKey(EVENT_ID, "seat-2"),
    ]);
    expect(redis.client.mget).toHaveBeenCalledWith([
      `ticket:hold:${EVENT_ID}:seat-1`,
      `ticket:hold:${EVENT_ID}:seat-2`,
    ]);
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
