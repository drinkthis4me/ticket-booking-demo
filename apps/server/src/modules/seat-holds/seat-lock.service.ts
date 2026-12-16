import { Injectable, Logger } from "@nestjs/common";
import { INTERNAL_ERROR_CODE } from "@ticket-booking/types";
import { ProblemException } from "@/common/problem/problem.exception";
import { RedisService } from "@/core/redis/redis.service";
import { holdKey } from "./hold-key";

const ACQUIRE_LOCKS_LUA = `
local ttl = tonumber(ARGV[2])

if not ttl or ttl <= 0 or ttl ~= math.floor(ttl) then
  return redis.error_reply("Invalid TTL")
end

for i = 1, #KEYS do
  if redis.call("EXISTS", KEYS[i]) == 1 then
    return 0
  end
end

for i = 1, #KEYS do
  redis.call("SET", KEYS[i], ARGV[1], "EX", ttl)
end

return 1
`;

const RELEASE_OWNED_LOCKS_LUA = `
local released = 0

for i = 1, #KEYS do
  if redis.call("GET", KEYS[i]) == ARGV[1] then
    redis.call("DEL", KEYS[i])
    released = released + 1
  end
end

return released
`;

@Injectable()
export class SeatLockService {
  private readonly logger = new Logger(SeatLockService.name);

  constructor(private readonly redis: RedisService) {}

  async getHeldSeatIds(eventId: string, eventSeatIds: string[]): Promise<ReadonlySet<string>> {
    if (eventSeatIds.length === 0) return new Set<string>();

    try {
      const keys = eventSeatIds.map((id) => holdKey(eventId, id));
      const values = await this.redis.client.mget(...keys);
      const heldSeatIds = new Set<string>();

      for (let i = 0; i < eventSeatIds.length; i++) {
        if (values[i] != null) {
          heldSeatIds.add(eventSeatIds[i]!);
        }
      }

      return heldSeatIds;
    } catch (error) {
      this.logger.error("Failed to get held seat ids.", error);

      throw new ProblemException({
        status: 503,
        code: INTERNAL_ERROR_CODE.SERVICE_UNAVAILABLE,
        detail: "Seat availability is temporarily unavailable.",
      });
    }
  }

  async acquireSeats(
    eventId: string,
    eventSeatIds: string[],
    holdId: string,
    ttlSeconds: number,
  ): Promise<"acquired" | "conflict"> {
    if (eventSeatIds.length === 0) {
      throw new ProblemException({
        status: 400,
        code: INTERNAL_ERROR_CODE.INVALID_HOLD_REQUEST,
        detail: "At least one seat is required.",
      });
    }

    if (!Number.isSafeInteger(ttlSeconds) || ttlSeconds <= 0) {
      throw new Error("ttlSeconds must be a positive integer.");
    }

    const keys = eventSeatIds.map((seatId) => holdKey(eventId, seatId));

    try {
      const result = await this.redis.client.eval(
        ACQUIRE_LOCKS_LUA,
        keys.length,
        ...keys,
        holdId,
        String(ttlSeconds),
      );

      const normalized = Number(result);

      if (normalized === 1) return "acquired";
      if (normalized === 0) return "conflict";

      throw new Error("Unexpected Redis acquire result.");
    } catch (error) {
      this.logger.error("Failed to acquire seat locks.", error);

      throw new ProblemException({
        status: 503,
        code: INTERNAL_ERROR_CODE.HOLD_SERVICE_UNAVAILABLE,
        detail: "Seat hold service is temporarily unavailable.",
      });
    }
  }

  async releaseOwnedSeats(
    eventId: string,
    eventSeatIds: string[],
    holdId: string,
  ): Promise<number> {
    if (eventSeatIds.length === 0) return 0;

    const keys = eventSeatIds.map((seatId) => holdKey(eventId, seatId));

    try {
      const released = await this.redis.client.eval(
        RELEASE_OWNED_LOCKS_LUA,
        keys.length,
        ...keys,
        holdId,
      );

      const count = Number(released);

      if (!Number.isSafeInteger(count) || count < 0) {
        throw new Error("Unexpected Redis release result.");
      }

      return count;
    } catch (error) {
      this.logger.error("Failed to release owned seats.", error);

      throw new ProblemException({
        status: 503,
        code: INTERNAL_ERROR_CODE.HOLD_SERVICE_UNAVAILABLE,
        detail: "Seat hold service is temporarily unavailable.",
      });
    }
  }

  /**
   * Read-only ownership check. Returns how many of the given seat locks are currently
   * owned by this hold. Does not mutate Redis.
   */
  async countOwnedLocks(eventId: string, eventSeatIds: string[], holdId: string): Promise<number> {
    if (eventSeatIds.length === 0) return 0;

    const keys = eventSeatIds.map((seatId) => holdKey(eventId, seatId));

    try {
      const values = await this.redis.client.mget(...keys);

      let owned = 0;
      for (const value of values) {
        if (value === holdId) owned += 1;
      }

      return owned;
    } catch {
      throw new ProblemException({
        status: 503,
        code: INTERNAL_ERROR_CODE.HOLD_SERVICE_UNAVAILABLE,
        detail: "Seat hold service is temporarily unavailable.",
      });
    }
  }
}
