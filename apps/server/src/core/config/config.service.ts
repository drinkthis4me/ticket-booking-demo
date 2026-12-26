import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { Env } from "./env.schema";

@Injectable()
export class AppConfigService {
  constructor(private readonly configService: ConfigService<Env, true>) {}

  get isProduction(): boolean {
    return this.configService.get("NODE_ENV", { infer: true }) === "production";
  }

  get port(): number {
    return this.configService.get("PORT", { infer: true });
  }

  get databaseUrl(): string {
    return this.configService.get("DATABASE_URL", { infer: true });
  }

  get redisHost(): string {
    return this.configService.get("REDIS_HOST", { infer: true });
  }

  get redisPort(): number {
    return this.configService.get("REDIS_PORT", { infer: true });
  }

  get appUrl(): string {
    return this.configService.get("APP_URL", { infer: true });
  }

  get trustProxy(): number {
    return this.configService.get("TRUST_PROXY", { infer: true });
  }

  get holdTtlSeconds(): number {
    return this.configService.get("HOLD_TTL_SECONDS", { infer: true });
  }

  get holdMaxSeats(): number {
    return this.configService.get("HOLD_MAX_SEATS", { infer: true });
  }

  get holdPendingStaleSeconds(): number {
    return this.configService.get("HOLD_PENDING_STALE_SECONDS", { infer: true });
  }

  get ticketQrSecret(): string {
    return this.configService.get("TICKET_QR_SECRET", { infer: true });
  }
}
