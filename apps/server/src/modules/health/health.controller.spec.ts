import { RequestMethod, VersioningType } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { describe, expect, it } from "vitest";
import { API_PREFIX, API_VERSION } from "@/core/swagger/swagger.setup";
import { HEALTH_PATH, HealthController } from "./health.controller";

describe("HealthController", () => {
  it("reports the service as ok", () => {
    expect(new HealthController().check()).toEqual({ status: "ok" });
  });

  it("serves GET /health outside the API prefix and version", async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
    }).compile();
    const app = moduleRef.createNestApplication();
    app.setGlobalPrefix(API_PREFIX, {
      exclude: [{ path: HEALTH_PATH, method: RequestMethod.GET }],
    });
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: API_VERSION });
    await app.listen(0);

    try {
      const address = app.getHttpServer().address();
      if (!address || typeof address === "string") {
        throw new Error("Test server did not listen on a TCP port");
      }
      const origin = `http://127.0.0.1:${address.port}`;

      const response = await fetch(`${origin}/health`);
      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toEqual({ status: "ok" });

      const prefixed = await fetch(`${origin}/${API_PREFIX}/v${API_VERSION}/health`);
      expect(prefixed.status).toBe(404);
    } finally {
      await app.close();
    }
  });
});
