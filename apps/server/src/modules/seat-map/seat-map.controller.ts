import { Public } from "@nestjs/authentication";
import { Controller, Get, Param } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { INTERNAL_ERROR_CODE, eventIdSchema } from "@ticket-booking/types";
import type { SeatMapDto } from "@ticket-booking/types";
import { ProblemException } from "@/common/problem/problem.exception";
import { API_TAGS } from "@/core/swagger/api-tags";
import { GetSeatMapDoc } from "./seat-map.controller.doc";
import { SeatMapService } from "./seat-map.service";

@Public()
@ApiTags(API_TAGS.Events.name)
@Controller("events/:id/seat-map")
export class SeatMapController {
  constructor(private readonly seatMapService: SeatMapService) {}

  @Get()
  @GetSeatMapDoc()
  getSeatMap(@Param("id") id: string): Promise<SeatMapDto> {
    const parsed = eventIdSchema.safeParse(id);
    if (!parsed.success) {
      throw new ProblemException({
        status: 400,
        code: INTERNAL_ERROR_CODE.INVALID_EVENT_ID,
        detail: "Event id must be a valid UUID.",
        errors: parsed.error.issues.map((issue) => ({
          detail: issue.message,
          pointer: "#/id",
        })),
      });
    }
    return this.seatMapService.getSeatMap(parsed.data);
  }
}
