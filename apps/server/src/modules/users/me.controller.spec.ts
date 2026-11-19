import { describe, expect, it } from "vitest";
import type { SafeUser } from "./user.types";
import { MeController } from "./me.controller";

const user: SafeUser = {
  id: "user-1",
  email: "ada@example.com",
  name: "Ada",
  emailVerified: true,
  role: ["customer"],
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
};

describe("MeController", () => {
  it("returns only the public profile fields", () => {
    const controller = new MeController();

    expect(controller.me(user)).toEqual(user);
  });
});
