import { Controller, Get, HttpCode, HttpStatus, Param, Post, Query } from "@nestjs/common";
import { CurrentUser } from "@nestjs/authentication";
import { ApiTags } from "@nestjs/swagger";
import {
  bookingListQuerySchema,
  holdIdSchema,
  bookingIdSchema,
  type BookingDetailDto,
  type BookingListDto,
  type BookingListQueryDto,
  type PurchaseResponseDto,
} from "@ticket-booking/types";
import { API_TAGS } from "@/core/swagger/api-tags";
import type { SafeUser } from "../users/user.types";
import { BookingsService } from "./bookings.service";
import { GetBookingDetailDoc, ListBookingsDoc, PurchaseHoldDoc } from "./bookings.controller.doc";

@Controller()
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @ApiTags(API_TAGS.Holds.name)
  @Post("holds/:holdId/purchase")
  @HttpCode(HttpStatus.CREATED)
  @PurchaseHoldDoc()
  purchaseHold(
    @CurrentUser() user: SafeUser,
    @Param("holdId", { schema: holdIdSchema }) holdId: string,
  ): Promise<PurchaseResponseDto> {
    return this.bookingsService.purchaseHold(user.id, holdId);
  }

  @ApiTags(API_TAGS.Bookings.name)
  @Get("bookings")
  @ListBookingsDoc()
  listBookings(
    @CurrentUser() user: SafeUser,
    @Query({ schema: bookingListQuerySchema }) query: BookingListQueryDto,
  ): Promise<BookingListDto> {
    return this.bookingsService.listBookings(user.id, query);
  }

  @ApiTags(API_TAGS.Bookings.name)
  @Get("bookings/:bookingId")
  @GetBookingDetailDoc()
  getBookingDetail(
    @CurrentUser() user: SafeUser,
    @Param("bookingId", { schema: bookingIdSchema }) bookingId: string,
  ): Promise<BookingDetailDto> {
    return this.bookingsService.getBookingDetail(user.id, bookingId);
  }
}
