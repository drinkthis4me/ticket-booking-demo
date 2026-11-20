import { describe, expect, expectTypeOf, it } from "vitest";
import {
  sessionResponseSchema,
  signInResponseSchema,
  signUpResponseSchema,
  userResponseSchema,
} from "../src/index";
import type { SessionResponse, SignInResponse, SignUpResponse, UserResponse } from "../src/index";

const user = {
  id: "user-1",
  email: "ada@example.com",
  emailVerified: true,
  name: "Ada",
  role: ["customer"],
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-02T00:00:00.000Z",
};

describe("response schemas", () => {
  it("parses a public user response", () => {
    const parsed = userResponseSchema.parse(user);

    expect(parsed).toEqual(user);
    expectTypeOf(parsed).toEqualTypeOf<UserResponse>();
  });

  it("extends the user response with mfaRequired", () => {
    const parsed = signInResponseSchema.parse({ ...user, mfaRequired: false });

    expect(parsed).toEqual({ ...user, mfaRequired: false });
    expectTypeOf(parsed).toEqualTypeOf<SignInResponse>();
  });

  it("parses sign-up and session responses", () => {
    const signUp = signUpResponseSchema.parse({ email: "ada@example.com" });
    const session = sessionResponseSchema.parse({
      id: "session-1",
      createdAt: user.createdAt,
      lastActiveAt: user.updatedAt,
      current: true,
    });

    expect(signUp).toEqual({ email: "ada@example.com" });
    expect(session.current).toBe(true);
    expectTypeOf(signUp).toEqualTypeOf<SignUpResponse>();
    expectTypeOf(session).toEqualTypeOf<SessionResponse>();
  });

  it("rejects dates that are not ISO-8601 timestamps", () => {
    const result = userResponseSchema.safeParse({ ...user, createdAt: "2026-01-01" });

    expect(result.success).toBe(false);
  });
});
