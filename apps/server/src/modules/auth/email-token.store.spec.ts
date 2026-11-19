import type { AuthenticationStorage, EmailTokenRecord } from "@nestjs/authentication";
import type { RedisService } from "@/core/redis";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RedisEmailTokenStore } from "./email-token.store";

const CREATED_AT = new Date("2026-01-01T00:00:00.000Z");
const EXPIRES_AT = new Date("2026-01-01T00:30:00.000Z");

const record: EmailTokenRecord = {
  id: "a".repeat(64),
  purpose: "password-reset",
  userId: "user-1",
  email: "ada@example.com",
  fingerprint: "stored-fingerprint",
  createdAt: CREATED_AT,
  expiresAt: EXPIRES_AT,
};

function createStore() {
  const pipeline = {
    set: vi.fn(),
    zadd: vi.fn(),
    pexpire: vi.fn(),
    exec: vi.fn(),
  };
  const client = {
    pttl: vi.fn(),
    multi: vi.fn(),
    eval: vi.fn(),
  };
  const storage = { registerSource: vi.fn() };

  client.multi.mockReturnValue(pipeline);
  pipeline.exec.mockResolvedValue([]);

  const store = new RedisEmailTokenStore(
    { client } as unknown as RedisService,
    storage as unknown as AuthenticationStorage,
  );

  return { store, client, pipeline, storage };
}

describe("RedisEmailTokenStore", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(CREATED_AT);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("registers itself as the email token source", () => {
    const { store, storage } = createStore();

    expect(storage.registerSource).toHaveBeenCalledWith({ emailTokens: store });
  });

  describe("saveEmailToken", () => {
    it("stores the token by hash with a TTL and indexes it by expiry and user", async () => {
      const { store, client, pipeline } = createStore();
      client.pttl.mockResolvedValue(-2);
      client.eval.mockResolvedValue([]);

      await store.saveEmailToken(record);

      const key = `auth:email-token:password-reset:${record.id}`;
      expect(pipeline.set).toHaveBeenCalledWith(
        key,
        expect.stringContaining(CREATED_AT.toISOString()),
        "PX",
        30 * 60_000,
        "NX",
      );
      expect(pipeline.zadd).toHaveBeenCalledWith(
        "auth:email-token:password-reset:index",
        EXPIRES_AT.getTime(),
        key,
      );
      expect(pipeline.zadd).toHaveBeenCalledWith(
        "auth:email-token:password-reset:user:user-1",
        EXPIRES_AT.getTime(),
        key,
      );
      expect(pipeline.pexpire).toHaveBeenCalledWith(
        "auth:email-token:password-reset:user:user-1",
        30 * 60_000,
      );
      expect(pipeline.exec).toHaveBeenCalledTimes(1);
    });

    it("does not shorten a user index that already outlives the new token", async () => {
      const { store, client, pipeline } = createStore();
      client.pttl.mockResolvedValue(60 * 60_000);
      client.eval.mockResolvedValue([]);

      await store.saveEmailToken(record);

      expect(pipeline.pexpire).not.toHaveBeenCalled();
    });

    it("prunes expired and over-cap tokens after saving", async () => {
      const { store, client } = createStore();
      client.pttl.mockResolvedValue(-2);
      client.eval.mockResolvedValue([]);

      await store.saveEmailToken(record);

      expect(client.eval).toHaveBeenCalledWith(
        expect.stringContaining("ZRANGEBYSCORE"),
        2,
        "auth:email-token:password-reset:index",
        "auth:email-token:password-reset:user:",
        String(CREATED_AT.getTime()),
        "1000",
      );
    });
  });

  describe("consumeEmailToken", () => {
    it("returns the record with real dates when the token exists", async () => {
      const { store, client } = createStore();
      client.eval.mockResolvedValue(JSON.stringify(record));

      await expect(store.consumeEmailToken(record.id, "password-reset")).resolves.toEqual(record);
      expect(client.eval).toHaveBeenCalledWith(
        expect.stringContaining("redis.call('GET', KEYS[1])"),
        3,
        `auth:email-token:password-reset:${record.id}`,
        "auth:email-token:password-reset:index",
        "auth:email-token:password-reset:user:",
      );
    });

    it("returns undefined for a missing token", async () => {
      const { store, client } = createStore();
      client.eval.mockResolvedValue(null);

      await expect(
        store.consumeEmailToken("b".repeat(64), "password-reset"),
      ).resolves.toBeUndefined();
    });
  });

  it("deletes all of a user's tokens for one purpose", async () => {
    const { store, client } = createStore();

    await store.deleteUserEmailTokens("user-1", "password-reset");

    expect(client.eval).toHaveBeenCalledWith(
      expect.stringContaining("ZRANGE"),
      2,
      "auth:email-token:password-reset:user:user-1",
      "auth:email-token:password-reset:index",
    );
  });
});
