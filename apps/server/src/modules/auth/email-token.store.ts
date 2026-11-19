import { Injectable } from "@nestjs/common";
import {
  AuthenticationStorage,
  type EmailTokenPurpose,
  type EmailTokenRecord,
  type EmailTokenStore,
} from "@nestjs/authentication";
import { RedisService } from "@/core/redis";

const PREFIX = "auth:email-token:";

/**
 * Anyone can request a reset link, so the store has to stay bounded even
 * under a flood of requests for addresses that have no account.
 */
const MAX_PENDING_TOKENS = 1_000;

function tokenKey(purpose: EmailTokenPurpose, id: string): string {
  return `${PREFIX}${purpose}:${id}`;
}

function indexKey(purpose: EmailTokenPurpose): string {
  return `${PREFIX}${purpose}:index`;
}

function userIndexPrefix(purpose: EmailTokenPurpose): string {
  return `${PREFIX}${purpose}:user:`;
}

function userIndexKey(purpose: EmailTokenPurpose, userId: string): string {
  return `${userIndexPrefix(purpose)}${userId}`;
}

type StoredToken = Omit<EmailTokenRecord, "createdAt" | "expiresAt"> & {
  createdAt: string;
  expiresAt: string;
};

function serialize(record: EmailTokenRecord): string {
  const stored: StoredToken = {
    ...record,
    createdAt: record.createdAt.toISOString(),
    expiresAt: record.expiresAt.toISOString(),
  };
  return JSON.stringify(stored);
}

function deserialize(raw: string): EmailTokenRecord {
  const stored = JSON.parse(raw) as StoredToken;
  return {
    ...stored,
    createdAt: new Date(stored.createdAt),
    expiresAt: new Date(stored.expiresAt),
  };
}

/**
 * GET + DEL + both index removals in one step: a link is spent exactly once
 * however many requests present it at the same time.
 */
const CONSUME = `
local raw = redis.call('GET', KEYS[1])
if not raw then return false end
redis.call('DEL', KEYS[1])
redis.call('ZREM', KEYS[2], KEYS[1])
local record = cjson.decode(raw)
redis.call('ZREM', KEYS[3] .. record.userId, KEYS[1])
return raw
`;

/**
 * Drops tokens that expired before the newest token was issued, then the
 * oldest ones past the cap. Both the token keys and their index entries go.
 */
const PRUNE = `
local removed = redis.call('ZRANGEBYSCORE', KEYS[1], '-inf', ARGV[1])
local excess = redis.call('ZCARD', KEYS[1]) - tonumber(ARGV[2])
if excess > 0 then
  local oldest = redis.call('ZRANGE', KEYS[1], 0, excess - 1)
  for _, key in ipairs(oldest) do
    local seen = false
    for _, existing in ipairs(removed) do
      if existing == key then seen = true end
    end
    if not seen then table.insert(removed, key) end
  end
end
for _, key in ipairs(removed) do
  local raw = redis.call('GET', key)
  if raw then
    local record = cjson.decode(raw)
    redis.call('ZREM', KEYS[2] .. record.userId, key)
  end
  redis.call('DEL', key)
  redis.call('ZREM', KEYS[1], key)
end
return removed
`;

const DELETE_USER = `
local keys = redis.call('ZRANGE', KEYS[1], 0, -1)
for _, key in ipairs(keys) do
  redis.call('DEL', key)
  redis.call('ZREM', KEYS[2], key)
end
redis.call('DEL', KEYS[1])
return #keys
`;

/**
 * Redis-backed store for password reset and email verification tokens.
 * Tokens live at a key derived from their SHA-256 hash, so the raw token is
 * never persisted; sorted sets index them by expiry and by user.
 */
@Injectable()
export class RedisEmailTokenStore implements EmailTokenStore {
  constructor(
    private readonly redis: RedisService,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ emailTokens: this });
  }

  async saveEmailToken(record: EmailTokenRecord): Promise<void> {
    const key = tokenKey(record.purpose, record.id);
    const userKey = userIndexKey(record.purpose, record.userId);
    const ttl = Math.max(1, record.expiresAt.getTime() - Date.now());
    const userTtl = await this.redis.client.pttl(userKey);

    const pipeline = this.redis.client.multi();
    pipeline.set(key, serialize(record), "PX", ttl, "NX");
    pipeline.zadd(indexKey(record.purpose), record.expiresAt.getTime(), key);
    pipeline.zadd(userKey, record.expiresAt.getTime(), key);
    // The index outlives every token it points at, as the session index does.
    if (userTtl < ttl) {
      pipeline.pexpire(userKey, ttl);
    }
    await pipeline.exec();

    await this.redis.client.eval(
      PRUNE,
      2,
      indexKey(record.purpose),
      userIndexPrefix(record.purpose),
      String(record.createdAt.getTime()),
      String(MAX_PENDING_TOKENS),
    );
  }

  async consumeEmailToken(
    id: string,
    purpose: EmailTokenPurpose,
  ): Promise<EmailTokenRecord | undefined> {
    const raw = (await this.redis.client.eval(
      CONSUME,
      3,
      tokenKey(purpose, id),
      indexKey(purpose),
      userIndexPrefix(purpose),
    )) as string | null;

    return raw ? deserialize(raw) : undefined;
  }

  async deleteUserEmailTokens(userId: string, purpose: EmailTokenPurpose): Promise<void> {
    await this.redis.client.eval(DELETE_USER, 2, userIndexKey(purpose, userId), indexKey(purpose));
  }
}
