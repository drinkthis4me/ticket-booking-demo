import { Global, Module } from "@nestjs/common";
import { AppConfigModule } from "./config";
import { PrismaModule } from "./prisma/prisma.module";
import { RedisModule } from "./redis";

@Global()
@Module({
  imports: [AppConfigModule, PrismaModule, RedisModule],
  exports: [AppConfigModule, PrismaModule, RedisModule],
})
export class CoreModule {}
