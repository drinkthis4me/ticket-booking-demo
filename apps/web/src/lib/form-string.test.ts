import { describe, expect, it } from "vitest";
import { formString } from "./form-string";

describe("formString", () => {
  it("returns the string value when the field exists as a string", () => {
    const formData = new FormData();
    formData.set("username", "ada_lovelace");

    expect(formString(formData, "username")).toBe("ada_lovelace");
  });

  it("returns an empty string when the value is an empty string", () => {
    const formData = new FormData();
    formData.set("bio", "");

    expect(formString(formData, "bio")).toBe("");
  });

  it("returns an empty string when the key is missing", () => {
    const formData = new FormData();

    expect(formString(formData, "missingKey")).toBe("");
  });

  it("returns an empty string when the entry is a File rather than a string", () => {
    const formData = new FormData();
    const file = new File(["hello"], "notes.txt", { type: "text/plain" });
    formData.set("attachment", file);

    expect(formString(formData, "attachment")).toBe("");
  });

  it("returns the first value when multiple values exist for the same key", () => {
    const formData = new FormData();
    formData.append("tag", "first");
    formData.append("tag", "second");

    expect(formString(formData, "tag")).toBe("first");
  });
});
