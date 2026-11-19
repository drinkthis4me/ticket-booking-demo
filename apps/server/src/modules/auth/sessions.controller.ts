import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  Post,
} from "@nestjs/common";
import {
  CurrentSession,
  CurrentUser,
  Public,
  SessionService,
  SignInService,
  type SessionRecord,
} from "@nestjs/authentication";

@Controller("auth")
export class SessionsController {
  constructor(
    private readonly sessionService: SessionService,
    private readonly signInService: SignInService,
  ) {}

  @Get("sessions")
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
  async revoke(@CurrentUser("id") userId: string, @Param("id") id: string) {
    if (!(await this.sessionService.revoke(id, { userId }))) {
      throw new NotFoundException();
    }
  }

  // Public, so that a session still waiting for its second factor can sign
  // out too. Idempotent: signing out without a session is still a 204.
  @Public()
  @Post("sign-out")
  @HttpCode(HttpStatus.NO_CONTENT)
  async signOut() {
    await this.signInService.signOut();
  }

  @Post("sign-out-everywhere")
  @HttpCode(HttpStatus.NO_CONTENT)
  async signOutEverywhere(@CurrentUser("id") userId: string) {
    await this.signInService.signOutEverywhere(userId);
  }
}
