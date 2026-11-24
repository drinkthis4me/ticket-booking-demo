import type { SchemaObject, StandardSchemaConverter } from "@nestjs/swagger";
import { z } from "zod";

/**
 * Convert a Zod schema to an OpenAPI 3.0 schema.
 *
 * Input schemas (query/body) must not mark defaulted fields as required;
 * output schemas (responses) describe the validated response shape.
 */
export function zodToOpenApi(schema: z.ZodType, io: "input" | "output" = "output"): SchemaObject {
  return z.toJSONSchema(schema, { target: "openapi-3.0", io }) as SchemaObject;
}

/** Let Swagger use the same conversion for standard schemas supplied through decorators. */
export const zodStandardSchemaConverter: StandardSchemaConverter = (schema, options) => {
  if (!(schema instanceof z.ZodType)) {
    return undefined;
  }

  if (options.schemaType === "output") {
    return { schema: zodToOpenApi(schema, "output") };
  }

  // Zod pipes expose their validations only on the output side, but defaults
  // are only optional on the input side. Keep both for accurate request docs.
  const input = zodToOpenApi(schema, "input");
  const merged: SchemaObject = { ...zodToOpenApi(schema, "output") };
  if ("required" in input) {
    merged.required = input.required;
  } else {
    delete merged.required;
  }

  return { schema: merged };
};
