import { Controller, Delete, Get, HttpCode, HttpStatus, Param, Post } from "@nestjs/common";
import {
  CurrentSession,
  CurrentUser,
  Public,
  SessionService,
  SignInService,
  type SessionRecord,
} from "@nestjs/authentication";
import { ApiTags } from "@nestjs/swagger";
import { INTERNAL_ERROR_CODE } from "@ticket-booking/types";
import { ProblemException } from "@/common/problem/problem.exception";
import { API_TAGS } from "@/core/swagger/api-tags";
import {
  DeleteSessionDoc,
  GetSessionsDoc,
  PostSignOutDoc,
  PostSignOutEverywhereDoc,
} from "./sessions.controller.doc";

@Controller("auth")
@ApiTags(API_TAGS.Sessions.name)
export class SessionsController {
  constructor(
    private readonly sessionService: SessionService,
    private readonly signInService: SignInService,
  ) {}

  @Get("sessions")
  @GetSessionsDoc()
  async list(@CurrentUser("id") userId: string, @CurrentSession() current: SessionRecord) {
    const sessions = await this.sessionService.list(userId);
    return sessions.map(({ id, createdAt, lastActiveAt }) => ({
      id,
      createdAt,
      lastActiveAt,
      current: id === current.id,
    }));
  }

  // revoke() only ends a session of this user: another customer's id is a 404.
  @Delete("sessions/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @DeleteSessionDoc()
  async revoke(@CurrentUser("id") userId: string, @Param("id") id: string) {
    if (!(await this.sessionService.revoke(id, { userId }))) {
      throw new ProblemException({
        status: 404,
        code: INTERNAL_ERROR_CODE.SESSION_NOT_FOUND,
        detail: "Session not found.",
      });
    }
  }

  // Public, so that a session still waiting for its second factor can sign
  // out too. Idempotent: signing out without a session is still a 204.
  @Public()
  @Post("sign-out")
  @HttpCode(HttpStatus.NO_CONTENT)
  @PostSignOutDoc()
  async signOut() {
    await this.signInService.signOut();
  }

  @Post("sign-out-everywhere")
  @HttpCode(HttpStatus.NO_CONTENT)
  @PostSignOutEverywhereDoc()
  async signOutEverywhere(@CurrentUser("id") userId: string) {
    await this.signInService.signOutEverywhere(userId);
  }
}
