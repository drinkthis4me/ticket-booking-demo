import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { AppConfigService } from "./core/config";
import { StandardSchemaValidationPipe, VersioningType } from "@nestjs/common";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { API_PREFIX, API_VERSION, setupSwagger } from "./core/swagger/swagger.setup";

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(AppConfigService);

  app.set("trust proxy", config.trustProxy);
  app.enableCors({ origin: config.appUrl, credentials: true });
  app.setGlobalPrefix(API_PREFIX);
  app.enableShutdownHooks();
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  app.enableCsrfProtection({ trustedOrigins: [config.appUrl] });
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: API_VERSION,
  });

  setupSwagger(app);

  await app.listen(config.port);
}

bootstrap();
