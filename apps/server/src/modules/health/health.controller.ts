import { Public } from "@nestjs/authentication";
import { Controller, Get, VERSION_NEUTRAL } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { API_TAGS } from "@/core/swagger/api-tags";
import { GetHealthDoc } from "./health.controller.doc";

/** Kept in sync with the global prefix exclusion in main.ts. */
export const HEALTH_PATH = "health";

@Controller({ path: HEALTH_PATH, version: VERSION_NEUTRAL })
@ApiTags(API_TAGS.Health.name)
export class HealthController {
  @Public()
  @Get()
  @GetHealthDoc()
  check(): { status: "ok" } {
    return { status: "ok" };
  }
}
