import { afterEach, describe, expect, it, vi } from "vitest";
import type { AppConfigService } from "@/core/config";
import { RedisService } from "./redis.service";

interface RedisOptions {
  retryStrategy: (attempt: number) => number;
}

const { redis, Redis } = vi.hoisted(() => {
  const client = {
    on: vi.fn(),
    connect: vi.fn(),
    ping: vi.fn(),
    disconnect: vi.fn(),
  };
  const Constructor = vi.fn<(options: RedisOptions) => typeof client>(function () {
    return client;
  });

  return { redis: client, Redis: Constructor };
});

vi.mock("ioredis", () => ({ default: Redis }));

const config = {
  redisHost: "redis.internal",
  redisPort: 6380,
} as unknown as AppConfigService;

describe("RedisService", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("connects lazily and fails auth requests while Redis is unreachable", () => {
    new RedisService(config);

    expect(Redis).toHaveBeenCalledWith({
      host: "redis.internal",
      port: 6380,
      lazyConnect: true,
      enableOfflineQueue: false,
      maxRetriesPerRequest: 2,
      retryStrategy: expect.any(Function),
    });
  });

  it("caps the retry delay at two seconds", () => {
    new RedisService(config);
    const { retryStrategy } = Redis.mock.calls[0]![0];

    expect(retryStrategy(1)).toBe(200);
    expect(retryStrategy(10)).toBe(2_000);
    expect(retryStrategy(100)).toBe(2_000);
  });

  it("listens for errors so a lost connection does not crash the process", () => {
    new RedisService(config);

    expect(redis.on).toHaveBeenCalledWith("error", expect.any(Function));
  });

  it("verifies the connection at startup", async () => {
    const service = new RedisService(config);
    redis.connect.mockResolvedValue(undefined);
    redis.ping.mockResolvedValue("PONG");

    await expect(service.onModuleInit()).resolves.toBeUndefined();

    expect(redis.connect).toHaveBeenCalledTimes(1);
    expect(redis.ping).toHaveBeenCalledTimes(1);
  });

  it("fails startup with the Redis address when the connection fails", async () => {
    const service = new RedisService(config);
    redis.connect.mockRejectedValue(new Error("ECONNREFUSED"));

    await expect(service.onModuleInit()).rejects.toThrow(
      "Cannot reach Redis at redis.internal:6380 (ECONNREFUSED)",
    );
  });

  it("disconnects when the module is destroyed", () => {
    const service = new RedisService(config);

    service.onModuleDestroy();

    expect(redis.disconnect).toHaveBeenCalledTimes(1);
  });
});
