import { Public } from "@nestjs/authentication";
import { Controller, Get, Param } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { eventIdSchema } from "@ticket-booking/types";
import type { EventInventoryDto } from "@ticket-booking/types";
import { API_TAGS } from "@/core/swagger/api-tags";
import { GetEventInventoryDoc } from "./inventory.controller.doc";
import { InventoryService } from "./inventory.service";

@Public()
@ApiTags(API_TAGS.Events.name)
@Controller("events/:id/inventory")
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get()
  @GetEventInventoryDoc()
  getEventInventory(
    @Param("id", { schema: eventIdSchema }) id: string,
  ): Promise<EventInventoryDto> {
    return this.inventoryService.getEventInventory(id);
  }
}
