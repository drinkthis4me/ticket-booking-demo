import { Controller, Get } from "@nestjs/common";
import { CurrentUser } from "@nestjs/authentication";
import type { SafeUser } from "./user.types";

@Controller("me")
export class MeController {
  @Get()
  me(@CurrentUser() user: SafeUser) {
    return {
      email: user.email,
      name: user.name,
    };
  }
}
