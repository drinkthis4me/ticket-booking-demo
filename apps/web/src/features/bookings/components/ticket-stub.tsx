import { QRCodeSVG } from "qrcode.react";
import type { TicketStatusDto } from "@ticket-booking/types";
import { formatScannedAt, formatTicketLabel } from "../lib/format-booking";

interface TicketStubProps {
  eventTitle: string;
  eventDateLine: string;
  venueLine: string;
  orderReference: string;
  sectionName: string;
  rowLabel: string;
  seatNumber: number;
  ticketId: string;
  qrPayload: string;
  ticketStatus: TicketStatusDto;
  checkedInAt?: string;
  timeZone: string;
  voided?: boolean;
}

export function TicketStub({
  eventTitle,
  eventDateLine,
  venueLine,
  orderReference,
  sectionName,
  rowLabel,
  seatNumber,
  ticketId,
  qrPayload,
  ticketStatus,
  checkedInAt,
  timeZone,
  voided = false,
}: TicketStubProps) {
  const isVoid = voided || ticketStatus === "VOID";
  const isUsed = !isVoid && ticketStatus === "USED";
  const ticketLabel = formatTicketLabel(ticketId);

  return (
    <article
      className={`bg-white ${isVoid ? "border-ash" : "border-brand-ink"} border`}
      aria-label={`Ticket ${ticketLabel}, ${sectionName} row ${rowLabel} seat ${seatNumber}`}
    >
      <div className="bg-brand-red h-0.5 w-full" aria-hidden="true" />

      <div className="p-4 md:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-brand-ink text-[24px] leading-[1.2] font-bold tracking-[-0.015em]">
              {eventTitle}
            </p>
            <p className="type-small text-slate mt-2">{eventDateLine}</p>
            <p className="type-small text-slate mt-1">{venueLine}</p>
          </div>
          <p className="type-caption text-brand-ink tabular shrink-0">{orderReference}</p>
        </div>

        <div className="border-ash mt-4 border-t border-dashed pt-4">
          <div className="grid grid-cols-3 gap-0">
            <div className="pr-4">
              <p className="text-slate text-[10px] leading-[1.2] font-semibold tracking-[0.09em] uppercase">
                Section
              </p>
              <p className="tabular text-brand-ink mt-2 text-[24px] leading-none font-bold">
                {sectionName}
              </p>
            </div>
            <div className="border-ash border-l px-4">
              <p className="text-slate text-[10px] leading-[1.2] font-semibold tracking-[0.09em] uppercase">
                Row
              </p>
              <p className="tabular text-brand-ink mt-2 text-[24px] leading-none font-bold">
                {rowLabel}
              </p>
            </div>
            <div className="border-ash border-l pl-4">
              <p className="text-slate text-[10px] leading-[1.2] font-semibold tracking-[0.09em] uppercase">
                Seat
              </p>
              <p className="tabular text-brand-ink mt-2 text-[24px] leading-none font-bold">
                {seatNumber}
              </p>
            </div>
          </div>
        </div>

        <div className="border-ash mt-4 border-t border-dashed pt-4">
          <div className="flex flex-wrap items-start gap-4">
            {isVoid ? (
              <div
                className="border-ash bg-concrete flex h-40 w-40 items-center justify-center border"
                aria-label="Ticket void"
              >
                <p className="type-small text-slate">Ticket void</p>
              </div>
            ) : (
              <div className="border-ash border bg-white p-2">
                <QRCodeSVG
                  value={qrPayload}
                  size={160}
                  bgColor="#FFFFFF"
                  fgColor="#0D2D48"
                  aria-label={`QR code for ${ticketLabel}, ${sectionName} row ${rowLabel} seat ${seatNumber}`}
                />
              </div>
            )}

            <div className="min-w-0">
              {isVoid ? (
                <p className="type-small text-slate">This ticket is no longer valid.</p>
              ) : isUsed ? (
                <>
                  <p className="type-small text-brand-ink">Scanned</p>
                  {checkedInAt && (
                    <p className="type-small text-slate tabular mt-1">
                      Scanned {formatScannedAt(checkedInAt, timeZone)}
                    </p>
                  )}
                </>
              ) : (
                <p className="type-small text-brand-ink">Scan at entry</p>
              )}
              <p className="type-caption text-slate tabular mt-2">{ticketLabel}</p>
            </div>
          </div>
        </div>

        <p className="text-slate mt-4 text-[10px] leading-[1.2] font-semibold tracking-[0.09em] uppercase">
          Mobile ticket. One scan per entry.
        </p>
      </div>
    </article>
  );
}
