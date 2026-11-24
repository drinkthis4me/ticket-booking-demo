import { applyDecorators } from "@nestjs/common";
import { ApiOkResponse, ApiOperation } from "@nestjs/swagger";
import { responseRef } from "@/core/swagger/response-schemas";

export function GetCatalogDoc() {
  return applyDecorators(
    ApiOperation({
      summary: "Home catalog",
      description:
        "Curated categories, featured event, home placements, and recently published announcements for the front page.",
    }),
    ApiOkResponse({
      content: { "application/json": { schema: responseRef("EventCatalog") } },
    }),
  );
}
