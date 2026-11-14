import { Controller, Get, Inject } from "@nestjs/common";
import { ClientProxy, EventPattern, MessagePattern, Payload } from "@nestjs/microservices";
import type { BookingSummary } from "@ticket-booking/types";
import { firstValueFrom, timeout } from "rxjs";
import { AppService } from "./app.service";

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    @Inject("REDIS_SERVICE") private readonly redisClient: ClientProxy,
  ) {}

  @Get()
  getSampleBooking(): BookingSummary {
    return this.appService.getSampleBooking();
  }

  @Get("ping")
  async sendPing() {
    return firstValueFrom(
      this.redisClient.send({ cmd: "ping" }, { source: "http" }).pipe(timeout(5000)),
    );
  }

  @MessagePattern({ cmd: "ping" })
  ping(@Payload() data: unknown) {
    return { ok: true, data, ts: Date.now() };
  }

  @EventPattern("ticket.created")
  handleTicketCreated(@Payload() data: { ticketId: string }) {
    console.log("ticket.created", data);
  }
}
