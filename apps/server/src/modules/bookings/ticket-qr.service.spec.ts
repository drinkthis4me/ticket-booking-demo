import type { AppConfigService } from "@/core/config";
import { describe, expect, it } from "vitest";
import { TicketQrService } from "./ticket-qr.service";

const SECRET = "test-ticket-qr-secret-1234567890";
const OTHER_SECRET = "different-secret-0987654321";
const TICKET_ID = "33333333-3333-4333-8333-333333333333";

function createService(secret = SECRET): TicketQrService {
  return new TicketQrService({ ticketQrSecret: secret } as unknown as AppConfigService);
}

describe("TicketQrService", () => {
  it("sign produces a deterministic ticketId.signature token in base64url format", () => {
    const service = createService();

    const token1 = service.sign(TICKET_ID);
    const token2 = service.sign(TICKET_ID);

    expect(token1).toBe(token2);
    expect(token1.startsWith(`${TICKET_ID}.`)).toBe(true);

    const [ticketId, signature] = token1.split(".");
    expect(ticketId).toBe(TICKET_ID);
    expect(signature).toBeTruthy();
    expect(signature).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it("verify accepts a valid token", () => {
    const service = createService();
    const token = service.sign(TICKET_ID);

    expect(service.verify(token)).toEqual({ ticketId: TICKET_ID, valid: true });
  });

  it("verify rejects a tampered signature", () => {
    const service = createService();
    const token = service.sign(TICKET_ID);
    const [ticketId, signature] = token.split(".");
    const tampered = `${ticketId}.${signature!.slice(0, -1)}${signature!.endsWith("A") ? "B" : "A"}`;

    const result = service.verify(tampered);

    expect(result.ticketId).toBe(TICKET_ID);
    expect(result.valid).toBe(false);
  });

  it("verify rejects a token signed with a different secret", () => {
    const issuer = createService(SECRET);
    const verifier = createService(OTHER_SECRET);
    const token = issuer.sign(TICKET_ID);

    expect(verifier.verify(token)).toEqual({ ticketId: TICKET_ID, valid: false });
  });

  it("verify rejects malformed token formats", () => {
    const service = createService();

    expect(service.verify("")).toEqual({ ticketId: "", valid: false });
    expect(service.verify("no-dot")).toEqual({ ticketId: "", valid: false });
    expect(service.verify(".signature-only")).toEqual({ ticketId: "", valid: false });
    expect(service.verify(`${TICKET_ID}.`)).toEqual({ ticketId: "", valid: false });
  });

  it("verify rejects when ticketId is altered but signature is reused", () => {
    const service = createService();
    const token = service.sign(TICKET_ID);
    const [, signature] = token.split(".");
    const otherTicketId = "44444444-4444-4444-8444-444444444444";

    expect(service.verify(`${otherTicketId}.${signature}`)).toEqual({
      ticketId: otherTicketId,
      valid: false,
    });
  });
});
