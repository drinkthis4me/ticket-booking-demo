import { describe, expect, it } from "vitest";
import { eventIdSchema } from "./event-detail";

const VALID_ID = "11111111-1111-4111-8111-111111111111";

describe("eventIdSchema", () => {
  it("accepts and returns a UUID unchanged", () => {
    expect(eventIdSchema.parse(VALID_ID)).toBe(VALID_ID);
  });

  it.each([
    ["a slug", "jazz-night"],
    ["an empty string", ""],
    ["a truncated UUID", "11111111-1111-4111-8111"],
    ["a non-hex UUID", "zzzzzzzz-zzzz-4zzz-8zzz-zzzzzzzzzzzz"],
  ])("rejects %s", (_case, id) => {
    expect(eventIdSchema.safeParse(id).success).toBe(false);
  });
});
