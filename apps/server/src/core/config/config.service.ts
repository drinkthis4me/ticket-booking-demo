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
}
