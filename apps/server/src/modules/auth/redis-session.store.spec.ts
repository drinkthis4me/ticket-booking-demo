import type { AuthenticationStorage, SessionRecord } from "@nestjs/authentication";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { RedisService } from "@/core/redis";
import { RedisSessionStore } from "./redis-session.store";

const CREATED_AT = new Date("2026-01-01T00:00:00.000Z");

function makeSession(overrides: Partial<SessionRecord> = {}): SessionRecord {
  return {
    id: "session-1",
    userId: "user-1",
    createdAt: CREATED_AT,
    expiresAt: new Date("2026-01-02T00:00:00.000Z"),
    lastActiveAt: CREATED_AT,
    ...overrides,
  };
}

/** The JSON shape `RedisSessionStore` writes, for fixtures read back by `getSession()`. */
function stored(record: SessionRecord): string {
  const { extra: _extra, createdAt, expiresAt, lastActiveAt, ...rest } = record;
  return JSON.stringify({
    ...rest,
    createdAt: createdAt.toISOString(),
    expiresAt: expiresAt.toISOString(),
    lastActiveAt: lastActiveAt.toISOString(),
  });
}

function createStore() {
  const client = {
    get: vi.fn(),
    eval: vi.fn(),
    smembers: vi.fn(),
    mget: vi.fn(),
    srem: vi.fn(),
    multi: vi.fn(),
  };
  const storage = { registerSource: vi.fn() };

  const store = new RedisSessionStore(
    { client } as unknown as RedisService,
    storage as unknown as AuthenticationStorage,
  );

  return { store, client, storage };
}

describe("RedisSessionStore", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("registers itself as the session source", () => {
    const { store, storage } = createStore();

    expect(storage.registerSource).toHaveBeenCalledWith({ sessions: store });
  });

  describe("getSession", () => {
    it("returns undefined for a missing session", async () => {
      const { store, client } = createStore();
      client.get.mockResolvedValue(null);

      await expect(store.getSession("session-1")).resolves.toBeUndefined();

      expect(client.get).toHaveBeenCalledWith("auth:session:session-1");
    });

    it("restores dates and metadata from the stored JSON", async () => {
      const { store, client } = createStore();
      const record = makeSession({ metadata: { userAgent: "test browser" } });
      client.get.mockResolvedValue(stored(record));

      await expect(store.getSession(record.id)).resolves.toEqual(record);
    });
  });

  describe("createSession", () => {
    it("writes the session and its user index with the remaining lifetime", async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-01-01T12:00:00.000Z"));

      const { store, client } = createStore();
      const record = makeSession({
        expiresAt: new Date("2026-01-02T12:00:00.000Z"),
        metadata: { userAgent: "test browser" },
      });

      await store.createSession(record);

      const [script, keyCount, sessionKey, userKey, payload, ttl] = client.eval.mock.calls[0]!;

      expect(script).toEqual(expect.stringContaining("redis.call"));
      expect(keyCount).toBe(2);
      expect(sessionKey).toBe("auth:session:session-1");
      expect(userKey).toBe("auth:user:user-1:sessions");
      expect(ttl).toBe(String(24 * 60 * 60 * 1000));
      expect(JSON.parse(payload as string)).toEqual({
        id: "session-1",
        userId: "user-1",
        createdAt: CREATED_AT.toISOString(),
        expiresAt: "2026-01-02T12:00:00.000Z",
        lastActiveAt: CREATED_AT.toISOString(),
        metadata: { userAgent: "test browser" },
      });
    });

    it("never stores the per-read extra data", async () => {
      const { store, client } = createStore();

      await store.createSession(makeSession({ extra: { user: { id: "user-1" } } }));

      const payload = client.eval.mock.calls[0]![4] as string;
      expect(JSON.parse(payload)).not.toHaveProperty("extra");
    });

    it("uses the shortest possible TTL for an already-expired session", async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-01-03T00:00:00.000Z"));

      const { store, client } = createStore();

      await store.createSession(makeSession());

      expect(client.eval.mock.calls[0]![5]).toBe("1");
    });
  });

  describe("touchSession", () => {
    it("records the activity timestamp conditionally in Redis", async () => {
      const { store, client } = createStore();
      const lastActiveAt = new Date("2026-01-01T01:00:00.000Z");

      await store.touchSession("session-1", lastActiveAt);

      expect(client.eval).toHaveBeenCalledWith(
        expect.any(String),
        1,
        "auth:session:session-1",
        lastActiveAt.toISOString(),
      );
    });
  });

  describe("deleteSession", () => {
    it("reports whether redis deleted the session", async () => {
      const { store, client } = createStore();
      client.eval.mockResolvedValueOnce(1).mockResolvedValueOnce(0);

      await expect(store.deleteSession("session-1")).resolves.toBe(true);
      await expect(store.deleteSession("session-1")).resolves.toBe(false);

      expect(client.eval).toHaveBeenCalledWith(
        expect.any(String),
        1,
        "auth:session:session-1",
        "auth:user:",
      );
    });
  });

  describe("listUserSessions", () => {
    it("returns an empty list without reading keys when the index is empty", async () => {
      const { store, client } = createStore();
      client.smembers.mockResolvedValue([]);

      await expect(store.listUserSessions("user-1")).resolves.toEqual([]);

      expect(client.smembers).toHaveBeenCalledWith("auth:user:user-1:sessions");
      expect(client.mget).not.toHaveBeenCalled();
    });

    it("returns every live record and prunes index entries whose session expired", async () => {
      const { store, client } = createStore();
      const first = makeSession({ id: "session-1" });
      const second = makeSession({ id: "session-2" });
      client.smembers.mockResolvedValue([
        "auth:session:session-1",
        "auth:session:session-2",
        "auth:session:expired",
      ]);
      client.mget.mockResolvedValue([stored(first), stored(second), null]);

      await expect(store.listUserSessions("user-1")).resolves.toEqual([first, second]);

      expect(client.mget).toHaveBeenCalledWith([
        "auth:session:session-1",
        "auth:session:session-2",
        "auth:session:expired",
      ]);
      expect(client.srem).toHaveBeenCalledWith("auth:user:user-1:sessions", "auth:session:expired");
    });

    it("does not write to the index when every listed session still exists", async () => {
      const { store, client } = createStore();
      const record = makeSession();
      client.smembers.mockResolvedValue(["auth:session:session-1"]);
      client.mget.mockResolvedValue([stored(record)]);

      await expect(store.listUserSessions("user-1")).resolves.toEqual([record]);

      expect(client.srem).not.toHaveBeenCalled();
    });
  });

  describe("deleteUserSessions", () => {
    function pipeline() {
      const del = vi.fn();
      const exec = vi.fn().mockResolvedValue([]);
      const multi = { del, exec };
      del.mockReturnValue(multi);
      return multi;
    }

    it("deletes every indexed session and the index itself", async () => {
      const { store, client } = createStore();
      const multi = pipeline();
      client.smembers.mockResolvedValue(["auth:session:session-1", "auth:session:session-2"]);
      client.multi.mockReturnValue(multi);

      await store.deleteUserSessions("user-1");

      expect(multi.del).toHaveBeenNthCalledWith(
        1,
        "auth:session:session-1",
        "auth:session:session-2",
      );
      expect(multi.del).toHaveBeenNthCalledWith(2, "auth:user:user-1:sessions");
      expect(multi.exec).toHaveBeenCalledTimes(1);
    });

    it("still removes the empty index when there are no sessions", async () => {
      const { store, client } = createStore();
      const multi = pipeline();
      client.smembers.mockResolvedValue([]);
      client.multi.mockReturnValue(multi);

      await store.deleteUserSessions("user-1");

      expect(multi.del).toHaveBeenCalledTimes(1);
      expect(multi.del).toHaveBeenCalledWith("auth:user:user-1:sessions");
      expect(multi.exec).toHaveBeenCalledTimes(1);
    });
  });
});
