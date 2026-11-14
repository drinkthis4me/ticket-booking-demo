import { Inject, Injectable } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import { bookingSummarySchema, type BookingSummary } from "@ticket-booking/types";

@Injectable()
export class AppService {
  constructor(@Inject("REDIS_SERVICE") private readonly redisClient: ClientProxy) {}

  getSampleBooking(): BookingSummary {
    return bookingSummarySchema.parse({
      id: "booking-1",
      eventName: "Sample Event",
      seats: 2,
    });
  }

  emitTicketCreated(ticketId: string) {
    this.redisClient.emit("ticket.created", { ticketId });
  }
}
