import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "./app.module";
import { AppConfigService } from "./core/config";
import { StandardSchemaValidationPipe } from "@nestjs/common";

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(AppConfigService);

  app.set("trust proxy", config.trustProxy);
  app.enableCors({ origin: config.appUrl, credentials: true });
  app.setGlobalPrefix("api");
  app.enableShutdownHooks();
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  app.enableCsrfProtection({ trustedOrigins: [config.appUrl] });

  await app.listen(config.port);
}

bootstrap();
