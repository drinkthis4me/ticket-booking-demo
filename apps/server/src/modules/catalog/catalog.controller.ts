import { Public } from "@nestjs/authentication";
import { Controller, Get } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import type { eventCatalogDto as EventCatalogDto } from "@ticket-booking/types";
import { API_TAGS } from "@/core/swagger/api-tags";
import { GetCatalogDoc } from "./catalog.controller.doc";
import { CatalogService } from "./catalog.service";

@Controller("catalog")
@ApiTags(API_TAGS.Catalog.name)
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Public()
  @Get()
  @GetCatalogDoc()
  getHomeCatalog(): Promise<EventCatalogDto> {
    return this.catalogService.getHomeCatalog();
  }
}
