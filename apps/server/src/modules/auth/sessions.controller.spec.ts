import { ProblemException } from "@/common/problem/problem.exception";
import { SessionService, SignInService, type SessionRecord } from "@nestjs/authentication";
import { Test } from "@nestjs/testing";
import { request } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SessionsController } from "./sessions.controller";

function deleteRequest(url: string): Promise<number | undefined> {
  return new Promise((resolve, reject) => {
    const req = request(url, { method: "DELETE" }, (response) => {
      response.resume();
      response.on("end", () => resolve(response.statusCode));
    });
    req.on("error", reject);
    req.end();
  });
}

const CREATED_AT = new Date("2026-01-01T00:00:00.000Z");

const currentSession: SessionRecord = {
  id: "session-1",
  userId: "user-1",
  createdAt: CREATED_AT,
  expiresAt: new Date("2026-01-02T00:00:00.000Z"),
  lastActiveAt: CREATED_AT,
};

const otherSession: SessionRecord = {
  ...currentSession,
  id: "session-2",
  lastActiveAt: new Date("2026-01-01T01:00:00.000Z"),
};

function createController() {
  const sessionService = {
    list: vi.fn(),
    revoke: vi.fn(),
  };
  const signInService = {
    signOut: vi.fn(),
    signOutEverywhere: vi.fn(),
  };

  const controller = new SessionsController(
    sessionService as unknown as SessionService,
    signInService as unknown as SignInService,
  );

  return { controller, sessionService, signInService };
}

describe("SessionsController", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("list", () => {
    it("returns the user's sessions and marks the current one", async () => {
      const { controller, sessionService } = createController();
      sessionService.list.mockResolvedValue([currentSession, otherSession]);

      await expect(controller.list("user-1", currentSession)).resolves.toEqual([
        {
          id: "session-1",
          createdAt: CREATED_AT,
          lastActiveAt: CREATED_AT,
          current: true,
        },
        {
          id: "session-2",
          createdAt: CREATED_AT,
          lastActiveAt: new Date("2026-01-01T01:00:00.000Z"),
          current: false,
        },
      ]);

      expect(sessionService.list).toHaveBeenCalledWith("user-1");
    });
  });

  describe("revoke", () => {
    it("revokes a session of the current user", async () => {
      const { controller, sessionService } = createController();
      sessionService.revoke.mockResolvedValue(true);

      await expect(controller.revoke("user-1", "session-2")).resolves.toBeUndefined();

      expect(sessionService.revoke).toHaveBeenCalledWith("session-2", { userId: "user-1" });
    });

    it("answers 404 when the session is unknown or belongs to someone else", async () => {
      const { controller, sessionService } = createController();
      sessionService.revoke.mockResolvedValue(false);

      const error = await controller.revoke("user-1", "session-2").catch((e: unknown) => e);
      expect(error).toBeInstanceOf(ProblemException);
      expect((error as ProblemException).problem.code).toBe("SESSION_NOT_FOUND");
    });

    it("accepts a base64url session id through the route", async () => {
      const { sessionService } = createController();
      sessionService.revoke.mockResolvedValue(true);

      const moduleRef = await Test.createTestingModule({
        controllers: [SessionsController],
        providers: [
          { provide: SessionService, useValue: sessionService },
          {
            provide: SignInService,
            useValue: { signOut: vi.fn(), signOutEverywhere: vi.fn() },
          },
        ],
      }).compile();
      const app = moduleRef.createNestApplication();

      try {
        await app.init();
        const server = app.getHttpServer().listen(0, "127.0.0.1");
        await new Promise<void>((resolve, reject) => {
          server.once("listening", resolve);
          server.once("error", reject);
        });
        const { port } = server.address() as AddressInfo;

        // SessionRecord.id is the base64url SHA-256 of the cookie token: 43 characters
        const sessionId = Buffer.alloc(32, 7).toString("base64url");
        const status = await deleteRequest(`http://127.0.0.1:${port}/auth/sessions/${sessionId}`);

        expect(status).toBe(204);
        expect(sessionService.revoke).toHaveBeenCalledTimes(1);
        expect(sessionService.revoke.mock.calls[0]?.[0]).toBe(sessionId);
      } finally {
        await app.close();
      }
    }, 15_000);
  });

  describe("signOut", () => {
    it("ends the current session", async () => {
      const { controller, signInService } = createController();
      signInService.signOut.mockResolvedValue(true);

      await expect(controller.signOut()).resolves.toBeUndefined();

      expect(signInService.signOut).toHaveBeenCalledTimes(1);
    });
  });

  describe("signOutEverywhere", () => {
    it("ends every session of the current user", async () => {
      const { controller, signInService } = createController();
      signInService.signOutEverywhere.mockResolvedValue(undefined);

      await expect(controller.signOutEverywhere("user-1")).resolves.toBeUndefined();

      expect(signInService.signOutEverywhere).toHaveBeenCalledWith("user-1");
    });
  });
});
