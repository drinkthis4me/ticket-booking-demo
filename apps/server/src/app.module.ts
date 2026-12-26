import { Module } from "@nestjs/common";
import { AuthenticationModule } from "@nestjs/authentication";
import { ScheduleModule } from "@nestjs/schedule";
import { ThrottlerModule } from "@nestjs/throttler";
import { AuthModule } from "./modules/auth/auth.module";
import { HealthModule } from "./modules/health/health.module";
import { EventsModule } from "./modules/events/events.module";
import { CatalogModule } from "./modules/catalog/catalog.module";
import { InventoryModule } from "./modules/inventory/inventory.module";
import { SeatHoldsModule } from "./modules/seat-holds/seat-holds.module";
import { SeatMapModule } from "./modules/seat-map/seat-map.module";
import { BookingsModule } from "./modules/bookings/bookings.module";
import { AppConfigModule, AppConfigService } from "./core/config";
import { CoreModule } from "./core/core.module";

@Module({
  imports: [
    AppConfigModule,
    CoreModule,
    ScheduleModule.forRoot(),
    AuthModule,
    HealthModule,
    EventsModule,
    CatalogModule,
    InventoryModule,
    SeatMapModule,
    SeatHoldsModule,
    BookingsModule,

    ThrottlerModule.forRoot([
      {
        // Per client (IP; TRUST_PROXY makes that the browser behind Next).
        name: "authIp",
        ttl: 60_000,
        limit: 20,
        blockDuration: 60_000,
      },
      {
        // Per account, so rotating IPs does not buy extra password guesses.
        name: "authAccount",
        ttl: 5 * 60_000,
        limit: 10,
        blockDuration: 5 * 60_000,
        getTracker: (request) => {
          const email =
            typeof request.body?.email === "string" ? request.body.email.trim().toLowerCase() : "";
          return email ? `email:${email}` : `ip:${request.ip ?? "unknown"}`;
        },
        setHeaders: false,
      },
    ]),

    AuthenticationModule.forRootAsync({
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) => ({
        session: {
          absoluteTtl: "1d",
          idleTtl: "6h",
          // The web app may call the API from another origin (another port in
          // dev, another host in production); sign-in and CSRF trust it.
          trustedOrigins: [config.appUrl],
        },
        passwordReset: {
          // A page that asks for the new password and POSTs it with the token.
          // GET links are followed by mail scanners and link previews.
          url: `${config.appUrl}/reset-password`,
          ttl: "30m",
        },
        emailVerification: {
          url: `${config.appUrl}/verify-email`,
          ttl: "24h",
        },
      }),
    }),
  ],
})
export class AppModule {}
