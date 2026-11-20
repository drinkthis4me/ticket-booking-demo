import { Controller, Get } from "@nestjs/common";
import { CurrentUser } from "@nestjs/authentication";
import { ApiTags } from "@nestjs/swagger";
import { API_TAGS } from "@/core/swagger/api-tags";
import type { SafeUser } from "./user.types";
import { GetMeDoc } from "./me.controller.doc";

@Controller("me")
@ApiTags(API_TAGS.Users.name)
export class MeController {
  @Get()
  @GetMeDoc()
  me(@CurrentUser() user: SafeUser) {
    return user;
  }
}
