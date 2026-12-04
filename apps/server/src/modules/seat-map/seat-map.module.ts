import { Module } from "@nestjs/common";
import { SeatHoldsModule } from "../seat-holds/seat-holds.module";
import { SeatMapController } from "./seat-map.controller";
import { SeatMapService } from "./seat-map.service";

@Module({
  imports: [SeatHoldsModule],
  controllers: [SeatMapController],
  providers: [SeatMapService],
  exports: [SeatMapService],
})
export class SeatMapModule {}
