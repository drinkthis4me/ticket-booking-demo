import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { AppConfigService } from "./core/config";
import { RequestMethod, StandardSchemaValidationPipe, VersioningType } from "@nestjs/common";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { API_PREFIX, API_VERSION, setupSwagger } from "./core/swagger/swagger.setup";
import { HEALTH_PATH } from "./modules/health/health.controller";
import { ProblemDetailsFilter } from "./common/problem/problem-details.filter";
import { createValidationProblemException } from "./common/problem/validation";

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(AppConfigService);

  app.set("trust proxy", config.trustProxy);
  app.enableCors({ origin: config.appUrl, credentials: true });
  // The health probe must stay at /health so orchestrators need not know the
  // API prefix or version.
  app.setGlobalPrefix(API_PREFIX, {
    exclude: [{ path: HEALTH_PATH, method: RequestMethod.GET }],
  });
  app.enableShutdownHooks();
  app.useGlobalFilters(new ProblemDetailsFilter());
  app.useGlobalPipes(
    new StandardSchemaValidationPipe({
      exceptionFactory: (issues) => createValidationProblemException(issues),
    }),
  );
  app.enableCsrfProtection({ trustedOrigins: [config.appUrl] });
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: API_VERSION,
  });

  setupSwagger(app);

  await app.listen(config.port);
}

bootstrap();
