import { ProblemException } from "@/common/problem/problem.exception";
import { INTERNAL_ERROR_CODE, type SeatMapDto } from "@ticket-booking/types";
import { describe, expect, it, vi } from "vitest";
import { SeatMapController } from "./seat-map.controller";
import type { SeatMapService } from "./seat-map.service";

const EVENT_ID = "11111111-1111-4111-8111-111111111111";

function makeSeatMap(): SeatMapDto {
  return {
    eventId: EVENT_ID,
    event: {
      id: EVENT_ID,
      slug: "taipei-show",
      title: "Taipei Show",
      startsAt: "2026-07-01T19:00:00.000Z",
      doorsAt: "2026-07-01T18:00:00.000Z",
      timeZone: "Asia/Taipei",
      venue: {
        id: "22222222-2222-4222-8222-222222222222",
        name: "Taipei Hall",
        city: "Taipei",
      },
    },
    venue: {
      id: "22222222-2222-4222-8222-222222222222",
      name: "Taipei Hall",
      map: { width: 1200, height: 800 },
      mapElements: [],
    },
    priceTiers: [],
    sections: [],
    asOf: "2026-06-15T12:00:00.000Z",
  };
}

describe("SeatMapController.getSeatMap", () => {
  it("delegates to SeatMapService for a valid UUID", async () => {
    const seatMap = makeSeatMap();
    const seatMapService = { getSeatMap: vi.fn().mockResolvedValue(seatMap) };
    const controller = new SeatMapController(seatMapService as unknown as SeatMapService);

    await expect(controller.getSeatMap(EVENT_ID)).resolves.toBe(seatMap);

    expect(seatMapService.getSeatMap).toHaveBeenCalledTimes(1);
    expect(seatMapService.getSeatMap).toHaveBeenCalledWith(EVENT_ID);
  });

  it("throws INVALID_EVENT_ID ProblemException for invalid UUID and does not call service", () => {
    const seatMapService = { getSeatMap: vi.fn() };
    const controller = new SeatMapController(seatMapService as unknown as SeatMapService);

    let error: unknown;
    try {
      controller.getSeatMap("not-a-uuid");
    } catch (e) {
      error = e;
    }

    expect(error).toBeInstanceOf(ProblemException);
    const problem = (error as ProblemException).problem;
    expect(problem.status).toBe(400);
    expect(problem.code).toBe(INTERNAL_ERROR_CODE.INVALID_EVENT_ID);
    expect(problem.detail).toBe("Event id must be a valid UUID.");
    expect(problem.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          detail: expect.any(String),
          pointer: "#/id",
        }),
      ]),
    );
    expect(seatMapService.getSeatMap).not.toHaveBeenCalled();
  });

  it("propagates service failures", async () => {
    const failure = new ProblemException({
      status: 404,
      code: INTERNAL_ERROR_CODE.EVENT_NOT_FOUND,
      detail: "Event does not exist or is not published.",
    });
    const seatMapService = { getSeatMap: vi.fn().mockRejectedValue(failure) };
    const controller = new SeatMapController(seatMapService as unknown as SeatMapService);

    await expect(controller.getSeatMap(EVENT_ID)).rejects.toBe(failure);
    expect(seatMapService.getSeatMap).toHaveBeenCalledWith(EVENT_ID);
  });
});
