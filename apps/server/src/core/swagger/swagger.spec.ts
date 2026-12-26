import {
  EmailVerificationService,
  PasswordResetService,
  SessionService,
  SignInService,
} from "@nestjs/authentication";
import { RequestMethod, VersioningType } from "@nestjs/common";
import type { SchemaObject } from "@nestjs/swagger";
import { ThrottlerGuard } from "@nestjs/throttler";
import { Test } from "@nestjs/testing";
import { signUpSchema } from "@ticket-booking/types";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { AuthController } from "../../modules/auth/auth.controller";
import { EmailVerificationController } from "../../modules/auth/email-verification.controller";
import { PasswordResetController } from "../../modules/auth/password-reset.controller";
import { SessionsController } from "../../modules/auth/sessions.controller";
import { CredentialsService } from "../../modules/auth/credentials.service";
import { BookingsController } from "../../modules/bookings/bookings.controller";
import { BookingsService } from "../../modules/bookings/bookings.service";
import { CatalogController } from "../../modules/catalog/catalog.controller";
import { CatalogService } from "../../modules/catalog/catalog.service";
import { EventsController } from "../../modules/events/events.controller";
import { EventsService } from "../../modules/events/events.service";
import { HEALTH_PATH, HealthController } from "../../modules/health/health.controller";
import { HoldsController } from "../../modules/seat-holds/holds.controller";
import { HoldsService } from "../../modules/seat-holds/holds.service";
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
      CatalogController,
      EventsController,
      HoldsController,
      BookingsController,
    ],
    providers: [
      { provide: CredentialsService, useValue: {} },
      { provide: SignInService, useValue: {} },
      { provide: SessionService, useValue: {} },
      { provide: EmailVerificationService, useValue: {} },
      { provide: PasswordResetService, useValue: {} },
      { provide: UsersService, useValue: {} },
      { provide: CatalogService, useValue: {} },
      { provide: EventsService, useValue: {} },
      { provide: HoldsService, useValue: {} },
      { provide: BookingsService, useValue: {} },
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

  it("keeps defaulted fields optional in input schemas and required in output schemas", () => {
    const schema = z.object({ search: z.string(), page: z.number().int().default(1) });

    expect(zodToOpenApi(schema, "input")).toMatchObject({
      required: ["search"],
      properties: { page: { type: "integer", default: 1 } },
    });
    expect(zodToOpenApi(schema)).toMatchObject({
      required: ["search", "page"],
      properties: { page: { type: "integer", default: 1 } },
    });
  });

  it("documents every route with the global prefix and version", async () => {
    const document = await createDocument();

    expect(document.servers).toEqual([]);
    expect(document.tags).toEqual(
      Object.values(API_TAGS).map(({ name, description }) => ({ name, description })),
    );
    expect(document.tags).toContainEqual({
      name: API_TAGS.Events.name,
      description: API_TAGS.Events.description,
    });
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
        "/api/v1/bookings",
        "/api/v1/bookings/{bookingId}",
        "/api/v1/catalog",
        "/api/v1/events",
        "/api/v1/events/filters",
        "/api/v1/events/{id}",
        "/api/v1/events/{eventId}/holds",
        "/api/v1/holds/{holdId}",
        "/api/v1/holds/{holdId}/purchase",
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
          schema: {
            type: "object",
            required: ["email", "password"],
            properties: {
              email: {
                type: "string",
                format: "email",
                maxLength: 254,
                description: expect.stringContaining("Email"),
              },
              password: { type: "string", minLength: 8, maxLength: 128 },
            },
          },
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
            schema: {
              type: "object",
              required: ["email"],
              properties: {
                email: {
                  type: "string",
                  format: "email",
                  maxLength: 254,
                  description: expect.stringContaining("Email"),
                },
              },
            },
          },
        },
      },
    );
    expect(document.paths["/api/v1/auth/password-reset/request"]?.post?.requestBody).toMatchObject({
      content: {
        "application/json": {
          schema: {
            type: "object",
            required: ["email"],
            properties: {
              email: { type: "string", format: "email", maxLength: 254 },
            },
          },
        },
      },
    });
    expect(document.paths["/api/v1/me"]?.get?.security).toEqual([{ session: [] }]);
    expect(document.paths["/api/v1/catalog"]?.get).toMatchObject({
      tags: ["Catalog"],
      summary: "Home catalog",
      responses: {
        "200": {
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/EventCatalog" },
            },
          },
        },
      },
    });
  });

  it("documents the list events route with Zod-generated query parameters", async () => {
    const document = await createDocument();
    const listEvents = document.paths["/api/v1/events"]?.get;

    expect(listEvents).toMatchObject({
      tags: [API_TAGS.Events.name],
      summary: "List events",
      description: expect.stringContaining("multi-key sorting"),
      responses: {
        "200": {
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/EventList" },
            },
          },
        },
      },
    });
    expect(listEvents?.parameters).toHaveLength(8);
    expect(listEvents?.description).toContain("half-open interval");
    expect(listEvents?.parameters).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: "category",
          in: "query",
          required: false,
          schema: {
            type: "string",
            enum: ["concerts", "comedy", "theater", "sports", "festivals"],
          },
        }),
        expect.objectContaining({
          name: "city",
          in: "query",
          required: false,
          schema: { type: "string" },
        }),
        expect.objectContaining({
          name: "search",
          in: "query",
          required: false,
          schema: { type: "string" },
        }),
        expect.objectContaining({
          name: "sort",
          in: "query",
          required: false,
          description: expect.stringContaining("Comma-separated sort keys"),
          schema: expect.objectContaining({
            type: "string",
            default: "upcoming",
          }),
        }),
        expect.objectContaining({
          name: "starts_after",
          in: "query",
          required: false,
          schema: expect.objectContaining({ type: "string", format: "date-time" }),
        }),
        expect.objectContaining({
          name: "starts_before",
          in: "query",
          required: false,
          schema: expect.objectContaining({ type: "string", format: "date-time" }),
        }),
        expect.objectContaining({
          name: "page",
          in: "query",
          required: false,
          schema: expect.objectContaining({ type: "integer", default: 1, minimum: 1 }),
        }),
        expect.objectContaining({
          name: "pageSize",
          in: "query",
          required: false,
          schema: expect.objectContaining({
            type: "integer",
            default: 20,
            minimum: 1,
            maximum: 100,
          }),
        }),
      ]),
    );
  });

  it("documents the event detail route including invalid and missing ids", async () => {
    const document = await createDocument();
    const getEvent = document.paths["/api/v1/events/{id}"]?.get;

    expect(getEvent).toMatchObject({
      tags: [API_TAGS.Events.name],
      summary: "Event detail",
      description:
        "Return the public detail for an event by its id. Published, cancelled and postponed events are available; drafts are not.",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } },
      ],
      responses: {
        "200": {
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/EventDetail" },
            },
          },
        },
        "400": { description: "Invalid event id." },
        "404": { description: "No event detail matches the given id." },
      },
    });
  });

  it("documents the event filters route with the EventFilters response", async () => {
    const document = await createDocument();
    const getFilters = document.paths["/api/v1/events/filters"]?.get;

    expect(getFilters).toMatchObject({
      tags: [API_TAGS.Events.name],
      summary: "Event filter options",
      description: expect.stringContaining("cities with published events"),
      responses: {
        "200": {
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/EventFilters" },
            },
          },
        },
      },
    });
    expect(document.components?.schemas).toMatchObject({
      EventFilters: {
        type: "object",
        required: ["cities"],
        properties: {
          cities: {
            type: "array",
            items: {
              type: "object",
              required: ["value", "label"],
              properties: {
                value: { type: "string", minLength: 1 },
                label: { type: "string", minLength: 1 },
              },
            },
          },
        },
      },
    });
  });

  it("documents hold endpoints with the single HoldDetail response component", async () => {
    const document = await createDocument();

    expect(document.paths["/api/v1/events/{eventId}/holds"]?.post).toMatchObject({
      tags: [API_TAGS.Holds.name],
      summary: "Create a seat hold",
      responses: {
        "201": {
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/HoldDetail" },
            },
          },
        },
      },
    });

    expect(document.paths["/api/v1/holds/{holdId}"]?.get).toMatchObject({
      tags: [API_TAGS.Holds.name],
      summary: "Get hold details",
      responses: {
        "200": {
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/HoldDetail" },
            },
          },
        },
      },
    });

    expect(document.paths["/api/v1/holds/{holdId}"]?.delete).toMatchObject({
      tags: [API_TAGS.Holds.name],
      summary: "Release a seat hold",
      responses: {
        "204": { description: "Hold released (or already released)." },
      },
    });

    expect(document.components?.schemas).toMatchObject({
      HoldDetail: {
        type: "object",
        required: [
          "id",
          "eventId",
          "event",
          "status",
          "expiresAt",
          "serverNow",
          "seats",
          "totalMinor",
          "currencyCode",
        ],
        properties: {
          id: { type: "string", format: "uuid" },
          eventId: { type: "string", format: "uuid" },
          event: {
            type: "object",
            required: ["slug", "title", "startsAt", "timeZone", "venue"],
            properties: {
              slug: { type: "string" },
              title: { type: "string" },
              startsAt: { type: "string", format: "date-time" },
              doorsAt: { type: "string", format: "date-time" },
              timeZone: { type: "string" },
              venue: {
                type: "object",
                required: ["name", "city"],
                properties: {
                  name: { type: "string" },
                  city: { type: "string" },
                },
              },
            },
          },
          status: {
            type: "string",
            enum: ["PENDING", "ACTIVE", "CONSUMED", "EXPIRED", "RELEASED", "FAILED"],
          },
          expiresAt: { type: "string", format: "date-time" },
          serverNow: { type: "string", format: "date-time" },
          seats: {
            type: "array",
            items: {
              type: "object",
              required: ["eventSeatId", "sectionName", "rowLabel", "seatNumber", "priceMinor"],
              properties: {
                eventSeatId: { type: "string", format: "uuid" },
                sectionName: { type: "string" },
                rowLabel: { type: "string" },
                seatNumber: { type: "integer", minimum: 0 },
                priceMinor: { type: "integer", minimum: 0 },
              },
            },
          },
          totalMinor: { type: "integer", minimum: 0 },
          currencyCode: { type: "string", minLength: 3, maxLength: 3 },
          bookingId: { type: "string", format: "uuid" },
        },
      },
    });

    expect(document.components?.schemas).not.toHaveProperty("CreateHoldResponse");
    expect(document.components?.schemas).not.toHaveProperty("HoldDetailResponse");
  });

  it("registers the event list and event detail response schemas", async () => {
    const document = await createDocument();
    const schemas = document.components?.schemas ?? {};
    const eventList = schemas.EventList as SchemaObject;
    const eventDetail = schemas.EventDetail as SchemaObject;

    expect(Object.keys(eventList.properties ?? {}).sort()).toEqual(["events", "pagination"]);
    const eventSummary = (eventList.properties?.events as SchemaObject | undefined)?.items as
      | SchemaObject
      | undefined;
    expect(eventSummary?.required).not.toContain("publishedAt");
    expect(Object.keys(eventDetail.properties ?? {}).sort()).toEqual(
      [
        "id",
        "slug",
        "title",
        "subtitle",
        "description",
        "category",
        "eventLifecycle",
        "startsAt",
        "endsAt",
        "doorsAt",
        "minimumAge",
        "statusNotice",
        "timeZone",
        "venue",
        "images",
        "ticketing",
      ].sort(),
    );
    expect(schemas).toMatchObject({
      EventList: {
        type: "object",
        required: ["events", "pagination"],
        properties: {
          events: {
            type: "array",
            items: {
              type: "object",
              properties: {
                id: { type: "string", format: "uuid" },
                slug: { type: "string" },
                title: { type: "string" },
                category: { type: "string" },
                startsAt: { type: "string", format: "date-time" },
                publishedAt: { type: "string", format: "date-time" },
                eventLifecycle: {
                  type: "string",
                  enum: ["upcoming", "ongoing", "ended", "cancelled", "postponed"],
                },
                venue: { type: "object" },
                image: { type: "object" },
              },
            },
          },
          pagination: {
            type: "object",
            required: ["page", "pageSize", "totalItems", "totalPages"],
            properties: {
              page: { type: "integer", minimum: 1 },
              pageSize: { type: "integer", minimum: 1, maximum: 100 },
              totalItems: { type: "integer", minimum: 0 },
              totalPages: { type: "integer", minimum: 0 },
            },
          },
        },
      },
      EventDetail: {
        type: "object",
        required: [
          "id",
          "slug",
          "title",
          "description",
          "category",
          "eventLifecycle",
          "startsAt",
          "timeZone",
          "venue",
          "images",
          "ticketing",
        ],
        properties: {
          id: { type: "string", format: "uuid" },
          slug: { type: "string" },
          title: { type: "string" },
          subtitle: { type: "string" },
          description: { type: "string" },
          category: { type: "object" },
          eventLifecycle: {
            type: "string",
            enum: ["upcoming", "ongoing", "ended", "cancelled", "postponed"],
          },
          startsAt: { type: "string", format: "date-time" },
          endsAt: { type: "string", format: "date-time" },
          doorsAt: { type: "string", format: "date-time" },
          minimumAge: { type: "integer" },
          statusNotice: { type: "string" },
          timeZone: { type: "string" },
          venue: { type: "object" },
          images: { type: "object" },
          ticketing: { type: "object" },
        },
      },
    });
  });
});
