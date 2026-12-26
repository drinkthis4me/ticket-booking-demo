import type { INestApplication } from "@nestjs/common";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { DocumentBuilder, SwaggerModule, type SwaggerCustomOptions } from "@nestjs/swagger";
import { API_TAGS } from "./api-tags";
import { responseSchemaComponents } from "./response-schemas";
import { zodStandardSchemaConverter } from "./zod-to-openapi";

export const API_PREFIX = "api";
export const API_VERSION = "1";
const BASE_PATH = `/${API_PREFIX}/v${API_VERSION}`;

export function createSwaggerConfig() {
  const config = new DocumentBuilder()
    .setTitle("LiveTickets API")
    .setDescription(
      [
        "API server for LiveTickets.",
        "",
        `Every API endpoint is served under \`${BASE_PATH}\`.`,
        `The public liveness probe \`GET /health\` is unversioned and served at the root.`,
        "",
        "Protected endpoints use the HttpOnly session cookie set on sign-up or sign-in; cross-origin browser requests must come from the configured web app origin.",
      ].join("\n"),
    )
    .setVersion("1.0")
    .addCookieAuth(
      "__Host-sid",
      {
        type: "apiKey",
        in: "cookie",
        description:
          "Session cookie set by sign-up/sign-in. Enter its value in Authorize to try protected endpoints.",
      },
      "session",
    )
    .addTag(API_TAGS.Authentication.name, API_TAGS.Authentication.description)
    .addTag(API_TAGS.Sessions.name, API_TAGS.Sessions.description)
    .addTag(API_TAGS.EmailVerification.name, API_TAGS.EmailVerification.description)
    .addTag(API_TAGS.PasswordReset.name, API_TAGS.PasswordReset.description)
    .addTag(API_TAGS.Users.name, API_TAGS.Users.description)
    .addTag(API_TAGS.Health.name, API_TAGS.Health.description)
    .addTag(API_TAGS.Catalog.name, API_TAGS.Catalog.description)
    .addTag(API_TAGS.Events.name, API_TAGS.Events.description)
    .addTag(API_TAGS.Holds.name, API_TAGS.Holds.description)
    .addTag(API_TAGS.Bookings.name, API_TAGS.Bookings.description)
    .build();

  return {
    ...config,
    components: {
      ...config.components,
      schemas: {
        ...config.components?.schemas,
        ...responseSchemaComponents,
      },
    },
  };
}

const options: SwaggerCustomOptions = {
  explorer: true,
  swaggerOptions: {
    filter: true,
  },
};

export function createSwaggerDocument(app: INestApplication) {
  return SwaggerModule.createDocument(app, createSwaggerConfig(), {
    standardSchemaConverter: zodStandardSchemaConverter,
  });
}

export function setupSwagger(app: NestExpressApplication) {
  const documentFactory = () => createSwaggerDocument(app);
  SwaggerModule.setup(API_PREFIX, app, documentFactory, options);
}
