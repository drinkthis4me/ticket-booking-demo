import { Injectable } from "@nestjs/common";
import {
  AuthenticationStorage,
  type SessionRecord,
  type SessionStore,
} from "@nestjs/authentication";
import { RedisService } from "@/core/redis";

const SESSION_PREFIX = "auth:session:";
const USER_PREFIX = "auth:user:";

// One round trip per write. The session index gets the longest TTL of the
// sessions it holds, so it cannot expire while a session it points at lives.
const CREATE_SESSION = `
redis.call("SET", KEYS[1], ARGV[1], "PX", ARGV[2])
redis.call("SADD", KEYS[2], KEYS[1])
local ttl = redis.call("PTTL", KEYS[2])
if ttl < tonumber(ARGV[2]) then
  redis.call("PEXPIRE", KEYS[2], ARGV[2])
end
return 1
`;

// Only moves lastActiveAt forward, only while the session still exists, and
// keeps the absolute-expiry TTL. ISO-8601 UTC strings compare chronologically.
const TOUCH_SESSION = `
local raw = redis.call("GET", KEYS[1])
if not raw then return 0 end
local record = cjson.decode(raw)
if record.lastActiveAt >= ARGV[1] then return 0 end
record.lastActiveAt = ARGV[1]
redis.call("SET", KEYS[1], cjson.encode(record), "KEEPTTL")
return 1
`;

const DELETE_SESSION = `
local raw = redis.call("GET", KEYS[1])
if not raw then return 0 end
redis.call("DEL", KEYS[1])
local record = cjson.decode(raw)
redis.call("SREM", ARGV[1] .. record.userId .. ":sessions", KEYS[1])
return 1
`;

function sessionKey(id: string): string {
  return `${SESSION_PREFIX}${id}`;
}

function userSessionsKey(userId: string): string {
  return `${USER_PREFIX}${userId}:sessions`;
}

type StoredSession = Omit<SessionRecord, "createdAt" | "expiresAt" | "lastActiveAt"> & {
  createdAt: string;
  expiresAt: string;
  lastActiveAt: string;
};

function serialize(record: SessionRecord): string {
  // `extra` is a per-read join result, never part of the stored session.
  const { extra: _extra, ...session } = record;
  const stored: StoredSession = {
    ...session,
    createdAt: session.createdAt.toISOString(),
    expiresAt: session.expiresAt.toISOString(),
    lastActiveAt: session.lastActiveAt.toISOString(),
  };
  return JSON.stringify(stored);
}

function deserialize(raw: string): SessionRecord {
  const stored = JSON.parse(raw) as StoredSession;
  return {
    ...stored,
    createdAt: new Date(stored.createdAt),
    expiresAt: new Date(stored.expiresAt),
    lastActiveAt: new Date(stored.lastActiveAt),
  };
}

@Injectable()
export class RedisSessionStore implements SessionStore {
  constructor(
    private readonly redis: RedisService,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ sessions: this });
  }

  async getSession(id: string): Promise<SessionRecord | undefined> {
    const raw = await this.redis.client.get(sessionKey(id));
    return raw ? deserialize(raw) : undefined;
  }

  async createSession(record: SessionRecord): Promise<void> {
    const ttl = Math.max(1, record.expiresAt.getTime() - Date.now());
    await this.redis.client.eval(
      CREATE_SESSION,
      2,
      sessionKey(record.id),
      userSessionsKey(record.userId),
      serialize(record),
      String(ttl),
    );
  }

  async touchSession(id: string, lastActiveAt: Date): Promise<void> {
    await this.redis.client.eval(TOUCH_SESSION, 1, sessionKey(id), lastActiveAt.toISOString());
  }

  async deleteSession(id: string): Promise<boolean> {
    const deleted = await this.redis.client.eval(DELETE_SESSION, 1, sessionKey(id), USER_PREFIX);
    return Number(deleted) === 1;
  }

  async listUserSessions(userId: string): Promise<SessionRecord[]> {
    const key = userSessionsKey(userId);
    const ids = await this.redis.client.smembers(key);
    if (ids.length === 0) {
      return [];
    }

    const raw = await this.redis.client.mget(ids);
    const sessions: SessionRecord[] = [];
    const stale: string[] = [];

    raw.forEach((value, index) => {
      const id = ids[index];
      if (!id) {
        return;
      }
      if (value) {
        sessions.push(deserialize(value));
      } else {
        // Expired between the index write and now.
        stale.push(id);
      }
    });

    if (stale.length > 0) {
      await this.redis.client.srem(key, ...stale);
    }

    return sessions;
  }

  async deleteUserSessions(userId: string): Promise<void> {
    const key = userSessionsKey(userId);
    const ids = await this.redis.client.smembers(key);
    const pipeline = this.redis.client.multi();
    if (ids.length > 0) {
      pipeline.del(...ids);
    }
    pipeline.del(key);
    await pipeline.exec();
  }
}
