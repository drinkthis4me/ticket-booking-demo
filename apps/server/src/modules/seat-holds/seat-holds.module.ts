import { Module } from "@nestjs/common";
import { HoldExpirationProcessor } from "./hold-expiration.processor";
import { HoldsController } from "./holds.controller";
import { HoldsService } from "./holds.service";
import { SeatLockService } from "./seat-lock.service";

@Module({
  controllers: [HoldsController],
  providers: [SeatLockService, HoldsService, HoldExpirationProcessor],
  exports: [SeatLockService],
})
export class SeatHoldsModule {}
