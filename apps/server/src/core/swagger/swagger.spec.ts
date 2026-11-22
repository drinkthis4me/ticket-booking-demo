import {
  EmailVerificationService,
  PasswordResetService,
  SessionService,
  SignInService,
} from "@nestjs/authentication";
import { RequestMethod, VersioningType } from "@nestjs/common";
import { ThrottlerGuard } from "@nestjs/throttler";
import { Test } from "@nestjs/testing";
import { signUpSchema } from "@ticket-booking/types";
import { describe, expect, it } from "vitest";
import { AuthController } from "../../modules/auth/auth.controller";
import { EmailVerificationController } from "../../modules/auth/email-verification.controller";
import { PasswordResetController } from "../../modules/auth/password-reset.controller";
import { SessionsController } from "../../modules/auth/sessions.controller";
import { CredentialsService } from "../../modules/auth/credentials.service";
import { HEALTH_PATH, HealthController } from "../../modules/health/health.controller";
import { MeController } from "../../modules/users/me.controller";
import { UsersService } from "../../modules/users/users.service";
import { API_TAGS } from "./api-tags";
import { API_PREFIX, API_VERSION, createSwaggerDocument } from "./swagger.setup";
import { zodToOpenApi } from "./zod-to-openapi";

async function createDocument() {
  const moduleRef = await Test.createTestingModule({
    controllers: [
      AuthController,
      SessionsController,
      EmailVerificationController,
      PasswordResetController,
      MeController,
      HealthController,
    ],
    providers: [
      { provide: CredentialsService, useValue: {} },
      { provide: SignInService, useValue: {} },
      { provide: SessionService, useValue: {} },
      { provide: EmailVerificationService, useValue: {} },
      { provide: PasswordResetService, useValue: {} },
      { provide: UsersService, useValue: {} },
    ],
  })
    .overrideGuard(ThrottlerGuard)
    .useValue({ canActivate: () => true })
    .compile();

  const app = moduleRef.createNestApplication();
  app.setGlobalPrefix(API_PREFIX, {
    exclude: [{ path: HEALTH_PATH, method: RequestMethod.GET }],
  });
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: API_VERSION });
  await app.init();

  const document = createSwaggerDocument(app);
  await app.close();
  return document;
}

describe("Swagger documentation", () => {
  it("turns a Zod request schema into an OpenAPI 3.0 schema", () => {
    expect(zodToOpenApi(signUpSchema)).toMatchObject({
      type: "object",
      required: ["email", "password"],
      properties: {
        email: { type: "string", format: "email", maxLength: 254 },
        password: { type: "string", minLength: 8, maxLength: 128 },
      },
    });
  });

  it("documents every route with the global prefix and version", async () => {
    const document = await createDocument();

    expect(document.servers).toEqual([]);
    expect(document.tags).toEqual(
      Object.values(API_TAGS).map(({ name, description }) => ({ name, description })),
    );
    expect(Object.keys(document.paths).sort()).toEqual(
      [
        "/api/v1/auth/sessions",
        "/api/v1/auth/sessions/{id}",
        "/api/v1/auth/email-verification/send",
        "/api/v1/auth/email-verification/verify",
        "/api/v1/auth/password",
        "/api/v1/auth/password-reset/confirm",
        "/api/v1/auth/password-reset/request",
        "/api/v1/auth/sign-in",
        "/api/v1/auth/sign-out",
        "/api/v1/auth/sign-out-everywhere",
        "/api/v1/auth/sign-up",
        "/api/v1/me",
        "/health",
      ].sort(),
    );
  });

  it("documents request bodies, response types, and session auth", async () => {
    const document = await createDocument();

    expect(document.components?.securitySchemes?.session).toMatchObject({
      type: "apiKey",
      in: "cookie",
      name: "__Host-sid",
    });
    expect(document.components?.schemas).toMatchObject({
      UserResponse: {
        type: "object",
        properties: {
          email: { type: "string", format: "email" },
          createdAt: { type: "string", format: "date-time" },
        },
      },
      SignUpResponse: { properties: { email: { description: expect.any(String) } } },
    });
    expect(document.paths["/api/v1/auth/sign-up"]?.post?.requestBody).toMatchObject({
      content: {
        "application/json": {
          schema: { properties: { email: { format: "email" } } },
        },
      },
    });
    expect(document.paths["/api/v1/auth/sign-up"]?.post?.responses?.["200"]).toMatchObject({
      content: {
        "application/json": {
          schema: { $ref: "#/components/schemas/SignUpResponse" },
        },
      },
    });
    expect(document.paths["/api/v1/auth/sessions"]?.get?.responses?.["200"]).toMatchObject({
      content: {
        "application/json": {
          schema: { items: { $ref: "#/components/schemas/SessionResponse" } },
        },
      },
    });
    expect(document.paths["/api/v1/auth/email-verification/send"]?.post?.requestBody).toMatchObject(
      {
        content: {
          "application/json": {
            schema: { properties: { email: { format: "email" } } },
          },
        },
      },
    );
    expect(document.paths["/api/v1/me"]?.get?.security).toEqual([{ session: [] }]);
  });
});
