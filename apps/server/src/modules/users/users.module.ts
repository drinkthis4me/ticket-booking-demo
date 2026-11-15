import { PrismaModule } from "@/core/prisma/prisma.module";
import { Module } from "@nestjs/common";
import { UsersService } from "./users.service";
import { MeController } from "./me.controller";

@Module({
  imports: [PrismaModule],
  controllers: [MeController],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
