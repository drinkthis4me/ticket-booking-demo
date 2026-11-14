import { describe, expect, it, vi } from "vitest";
import type { ClientProxy } from "@nestjs/microservices";
import { AppService } from "./app.service";

describe("AppService", () => {
  it("returns a sample booking", () => {
    const redisClient = { emit: vi.fn(), send: vi.fn() } as unknown as ClientProxy;
    const service = new AppService(redisClient);

    expect(service.getSampleBooking()).toEqual({
      id: "booking-1",
      eventName: "Sample Event",
      seats: 2,
    });
  });
});
