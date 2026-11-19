import { Injectable } from "@nestjs/common";
import {
  AuthenticationRegistry,
  SessionCookieProvider,
  type SessionRecord,
} from "@nestjs/authentication";
import { UsersService } from "@/modules/users/users.service";
import type { SafeUser } from "@/modules/users/user.types";

@Injectable()
export class SessionAuth extends SessionCookieProvider<SafeUser> {
  constructor(
    private readonly usersService: UsersService,
    registry: AuthenticationRegistry,
  ) {
    super();
    // Adds this provider to the chain the guard runs for every request.
    registry.registerProvider(this);
  }

  // Called for every request with a live session cookie.
  // Returning null (the user was deleted) ends the session.
  validate(session: SessionRecord): Promise<SafeUser | null> {
    return this.usersService.findById(session.userId);
  }
}
