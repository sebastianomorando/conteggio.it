import { describe, expect, it } from "bun:test";
import {
  buildWebhookSignature,
  parseWebhookEvent,
  verifyWebhookSignature,
} from "../integrations/openapi-sdi/webhooks";

describe("openapi webhooks", () => {
  it("verifies valid signatures", () => {
    const rawBody = JSON.stringify({ event: "invoice.status.changed", invoiceId: "abc-123" });
    const secret = "super-secret-key";
    const signature = buildWebhookSignature(rawBody, secret);

    expect(verifyWebhookSignature(rawBody, signature, secret)).toBe(true);
    expect(verifyWebhookSignature(rawBody, signature, "wrong-secret")).toBe(false);
  });

  it("parses payload into event model", () => {
    const rawBody = JSON.stringify({
      event: "invoice.status.changed",
      invoiceId: "abc-123",
      status: "accepted",
      timestamp: "2026-02-17T10:00:00Z",
    });

    const event = parseWebhookEvent(rawBody);

    expect(event.event).toBe("invoice.status.changed");
    expect(event.invoiceId).toBe("abc-123");
    expect(event.status).toBe("accepted");
  });
});
