import { createHmac, timingSafeEqual } from "node:crypto";
import { Injectable } from "@nestjs/common";
import { AppConfigService } from "@/core/config";

function toBase64Url(buffer: Buffer): string {
  return buffer.toString("base64url");
}

function fromBase64Url(value: string): Buffer {
  return Buffer.from(value, "base64url");
}

@Injectable()
export class TicketQrService {
  constructor(private readonly config: AppConfigService) {}

  sign(ticketId: string): string {
    const signature = createHmac("sha256", this.config.ticketQrSecret).update(ticketId).digest();
    return `${ticketId}.${toBase64Url(signature)}`;
  }

  verify(token: string): { ticketId: string; valid: boolean } {
    const separator = token.lastIndexOf(".");
    if (separator <= 0 || separator === token.length - 1) {
      return { ticketId: "", valid: false };
    }

    const ticketId = token.slice(0, separator);
    const signaturePart = token.slice(separator + 1);

    let provided: Buffer;
    try {
      provided = fromBase64Url(signaturePart);
    } catch {
      return { ticketId, valid: false };
    }

    const expected = createHmac("sha256", this.config.ticketQrSecret).update(ticketId).digest();
    if (provided.length !== expected.length) {
      return { ticketId, valid: false };
    }

    return { ticketId, valid: timingSafeEqual(provided, expected) };
  }
}
