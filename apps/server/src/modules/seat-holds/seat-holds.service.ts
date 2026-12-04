import { Injectable } from "@nestjs/common";
import { INTERNAL_ERROR_CODE } from "@ticket-booking/types";
import { ProblemException } from "@/common/problem/problem.exception";
import { RedisService } from "@/core/redis/redis.service";
import { holdKey } from "./hold-key";

@Injectable()
export class SeatHoldsService {
  constructor(private readonly redis: RedisService) {}

  async getHeldSeatIds(eventId: string, eventSeatIds: string[]): Promise<ReadonlySet<string>> {
    if (eventSeatIds.length === 0) return new Set<string>();

    try {
      const keys = eventSeatIds.map((id) => holdKey(eventId, id));
      const values = await this.redis.client.mget(keys);
      const heldSeatIds = new Set<string>();

      for (let i = 0; i < eventSeatIds.length; i++) {
        if (values[i] != null) {
          heldSeatIds.add(eventSeatIds[i]!);
        }
      }

      return heldSeatIds;
    } catch {
      throw new ProblemException({
        status: 503,
        code: INTERNAL_ERROR_CODE.SERVICE_UNAVAILABLE,
        detail: "Seat availability is temporarily unavailable.",
      });
    }
  }
}
