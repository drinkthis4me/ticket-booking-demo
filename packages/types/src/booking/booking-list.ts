import { z } from "zod";
import { idSchema } from "../primitives/id";
import { isoDatetimeSchema, timeZoneSchema } from "../utils";
import { bookingStatusSchema, type BookingStatusDto } from "./booking-status";

export interface BookingListItemEventDto {
  title: string;
  slug: string;
  startsAt: string;
  timeZone: string;
  venueName: string;
  city: string;
}

export interface BookingListItemDto {
  id: string;
  status: BookingStatusDto;
  event: BookingListItemEventDto;
  ticketCount: number;
  totalMinor: number;
  currencyCode: string;
  createdAt: string;
}

export interface BookingListPaginationDto {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface BookingListDto {
  items: BookingListItemDto[];
  pagination: BookingListPaginationDto;
}

export const bookingListItemEventSchema: z.ZodType<BookingListItemEventDto> = z.object({
  title: z.string().min(1),
  slug: z.string().min(1),
  startsAt: isoDatetimeSchema,
  timeZone: timeZoneSchema,
  venueName: z.string().min(1),
  city: z.string().min(1),
});

export const bookingListItemSchema: z.ZodType<BookingListItemDto> = z.object({
  id: idSchema,
  status: bookingStatusSchema,
  event: bookingListItemEventSchema,
  ticketCount: z.int().min(1),
  totalMinor: z.int().min(0),
  currencyCode: z.string().length(3),
  createdAt: isoDatetimeSchema,
});

export const bookingListPaginationSchema: z.ZodType<BookingListPaginationDto> = z.object({
  page: z.int().min(1),
  pageSize: z.int().min(1),
  totalItems: z.int().min(0),
  totalPages: z.int().min(0),
});

export const bookingListSchema: z.ZodType<BookingListDto> = z.object({
  items: z.array(bookingListItemSchema),
  pagination: bookingListPaginationSchema,
});
