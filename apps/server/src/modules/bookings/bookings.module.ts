import { Module } from "@nestjs/common";
import { SeatHoldsModule } from "../seat-holds/seat-holds.module";
import { BookingsController } from "./bookings.controller";
import { BookingsService } from "./bookings.service";
import { TicketQrService } from "./ticket-qr.service";

@Module({
  imports: [SeatHoldsModule],
  controllers: [BookingsController],
  providers: [BookingsService, TicketQrService],
  exports: [BookingsService, TicketQrService],
})
export class BookingsModule {}
