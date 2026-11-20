import type { SchemaObject, StandardSchemaConverter } from "@nestjs/swagger";
import { z } from "zod";

/**
 * Convert a Zod schema to an OpenAPI 3.0 schema.
 */
export function zodToOpenApi(schema: z.ZodType): SchemaObject {
  return z.toJSONSchema(schema, { target: "openapi-3.0", io: "output" }) as SchemaObject;
}

/** Let Swagger use the same conversion for `@Body({ schema: ... })` schemas. */
export const zodStandardSchemaConverter: StandardSchemaConverter = (schema) => {
  if (schema instanceof z.ZodType) {
    return { schema: zodToOpenApi(schema) };
  }
  return undefined;
};
