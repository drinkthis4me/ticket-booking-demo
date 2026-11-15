import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import Redis from "ioredis";
import { AppConfigService } from "@/core/config";

const CONNECT_TIMEOUT_MS = 10_000;

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** Rejects if `promise` has not settled within `ms`, so boot cannot hang forever. */
async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let rejectOnTimeout!: (error: Error) => void;
  const timeout = new Promise<never>((_, reject) => {
    rejectOnTimeout = reject;
  });
  const timer = setTimeout(() => rejectOnTimeout(new Error(`timed out after ${ms}ms`)), ms);
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private static readonly logger = new Logger(RedisService.name);

  readonly client: Redis;

  constructor(private readonly config: AppConfigService) {
    this.client = new Redis({
      host: config.redisHost,
      port: config.redisPort,
      lazyConnect: true,
      // Sessions are useless when Redis is unreachable: fail the request
      // instead of queueing it until the connection comes back.
      enableOfflineQueue: false,
      maxRetriesPerRequest: 2,
      retryStrategy: (attempt) => Math.min(attempt * 200, 2_000),
    });

    // An `error` event with no listener is thrown by Node and kills the
    // process. Losing Redis must fail auth requests, not the whole API.
    this.client.on("error", (error: Error) => {
      RedisService.logger.warn(`Redis error: ${errorMessage(error)}`);
    });
  }

  async onModuleInit(): Promise<void> {
    // Fail at startup rather than on the first sign-in, with a message that
    // says which host to check.
    try {
      await withTimeout(
        this.client.connect().then(() => this.client.ping()),
        CONNECT_TIMEOUT_MS,
      );
    } catch (error) {
      throw new Error(
        `Cannot reach Redis at ${this.config.redisHost}:${this.config.redisPort} (${errorMessage(error)})`,
      );
    }
  }

  onModuleDestroy(): void {
    this.client.disconnect();
  }
}
