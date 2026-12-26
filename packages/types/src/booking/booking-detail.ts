import { z } from "zod";
import { idSchema } from "../primitives/id";
import { isoDatetimeSchema, timeZoneSchema } from "../utils";
import { BookingStatusDto, bookingStatusSchema } from "./booking-status";
import { TicketStatusDto, ticketStatusSchema } from "./ticket-status";

export interface BookingDetailEventVenueDto {
  name: string;
  address: string;
  city: string;
}

export interface BookingDetailEventDto {
  id: string;
  title: string;
  slug: string;
  startsAt: string;
  doorsAt?: string;
  timeZone: string;
  venue: BookingDetailEventVenueDto;
}

export interface BookingDetailTicketDto {
  status: TicketStatusDto;
  qrPayload: string;
  issuedAt: string;
  checkedInAt?: string;
}

export interface BookingDetailSeatDto {
  ticketId: string;
  sectionName: string;
  rowLabel: string;
  seatNumber: number;
  priceMinor: number;
  ticket: BookingDetailTicketDto;
}

export interface BookingDetailDto {
  id: string;
  status: BookingStatusDto;
  createdAt: string;
  event: BookingDetailEventDto;
  seats: BookingDetailSeatDto[];
  totalMinor: number;
  currencyCode: string;
}

export const bookingDetailEventVenueSchema: z.ZodType<BookingDetailEventVenueDto> = z.object({
  name: z.string().min(1),
  address: z.string().min(1),
  city: z.string().min(1),
});

export const bookingDetailEventSchema: z.ZodType<BookingDetailEventDto> = z.object({
  id: idSchema,
  title: z.string().min(1),
  slug: z.string().min(1),
  startsAt: isoDatetimeSchema,
  doorsAt: isoDatetimeSchema.optional(),
  timeZone: timeZoneSchema,
  venue: bookingDetailEventVenueSchema,
});

export const bookingDetailTicketSchema: z.ZodType<BookingDetailTicketDto> = z.object({
  status: ticketStatusSchema,
  qrPayload: z.string().min(1),
  issuedAt: isoDatetimeSchema,
  checkedInAt: isoDatetimeSchema.optional(),
});

export const bookingDetailSeatSchema: z.ZodType<BookingDetailSeatDto> = z.object({
  ticketId: idSchema,
  sectionName: z.string().min(1),
  rowLabel: z.string().min(1),
  seatNumber: z.int().positive(),
  priceMinor: z.int().min(0),
  ticket: bookingDetailTicketSchema,
});

export const bookingDetailSchema: z.ZodType<BookingDetailDto> = z.object({
  id: idSchema,
  status: bookingStatusSchema,
  createdAt: isoDatetimeSchema,
  event: bookingDetailEventSchema,
  seats: z.array(bookingDetailSeatSchema).min(1),
  totalMinor: z.int().min(0),
  currencyCode: z.string().length(3),
});
