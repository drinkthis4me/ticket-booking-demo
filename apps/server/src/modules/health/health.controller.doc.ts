import { applyDecorators } from "@nestjs/common";
import { ApiOkResponse, ApiOperation } from "@nestjs/swagger";

export function GetHealthDoc() {
  return applyDecorators(
    ApiOperation({
      summary: "Health check",
      description:
        "Liveness probe that reports whether the API process is running. It does not query external dependencies.",
    }),
    ApiOkResponse({
      schema: {
        type: "object",
        properties: { status: { type: "string", enum: ["ok"] } },
        required: ["status"],
      },
    }),
  );
}
