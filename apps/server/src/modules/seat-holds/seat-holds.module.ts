import { Module } from "@nestjs/common";
import { SeatHoldsService } from "./seat-holds.service";

@Module({
  providers: [SeatHoldsService],
  exports: [SeatHoldsService],
})
export class SeatHoldsModule {}
