import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Post } from "@nestjs/common";
import { CurrentUser } from "@nestjs/authentication";
import { ApiTags } from "@nestjs/swagger";
import {
  createHoldRequestSchema,
  eventIdSchema,
  holdIdSchema,
  type CreateHoldRequestDto,
  type HoldDetailDto,
} from "@ticket-booking/types";
import { API_TAGS } from "@/core/swagger/api-tags";
import type { SafeUser } from "../users/user.types";
import { CreateHoldDoc, GetHoldDoc, ReleaseHoldDoc } from "./holds.controller.doc";
import { HoldsService } from "./holds.service";

@ApiTags(API_TAGS.Holds.name)
@Controller()
export class HoldsController {
  constructor(private readonly holdsService: HoldsService) {}

  @Post("events/:eventId/holds")
  @CreateHoldDoc()
  createHold(
    @CurrentUser() user: SafeUser,
    @Param("eventId", { schema: eventIdSchema }) eventId: string,
    @Body({ schema: createHoldRequestSchema }) body: CreateHoldRequestDto,
  ): Promise<HoldDetailDto> {
    return this.holdsService.createHold(user.id, eventId, body);
  }

  @Get("holds/:holdId")
  @GetHoldDoc()
  getHold(
    @CurrentUser() user: SafeUser,
    @Param("holdId", { schema: holdIdSchema }) holdId: string,
  ): Promise<HoldDetailDto> {
    return this.holdsService.getHold(user.id, holdId);
  }

  @Delete("holds/:holdId")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ReleaseHoldDoc()
  async releaseHold(
    @CurrentUser() user: SafeUser,
    @Param("holdId", { schema: holdIdSchema }) holdId: string,
  ): Promise<void> {
    await this.holdsService.releaseHold(user.id, holdId);
  }
}
