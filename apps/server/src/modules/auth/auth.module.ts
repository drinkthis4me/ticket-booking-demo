import { Module } from "@nestjs/common";
import { UsersModule } from "../users/users.module";
import { SessionAuth } from "./sessionAuth.provider";
import { AuthController } from "./auth.controller";
import { CredentialsService } from "./credentials.service";
import { RedisSessionStore } from "./redis-session.store";
import { SessionsController } from "./sessions.controller";

@Module({
  imports: [UsersModule],
  controllers: [AuthController, SessionsController],
  providers: [SessionAuth, CredentialsService, RedisSessionStore],
})
export class AuthModule {}
