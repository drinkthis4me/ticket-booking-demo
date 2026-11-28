-- Support the LATERAL MIN(priceMinor) lookup used by GET /events price sorting.
DROP INDEX "EventSeat_eventId_status_idx";
CREATE INDEX "EventSeat_eventId_status_priceMinor_idx" ON "EventSeat"("eventId", "status", "priceMinor");
