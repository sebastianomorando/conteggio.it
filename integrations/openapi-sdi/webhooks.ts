import { createHmac, timingSafeEqual } from "node:crypto";
import type { OpenApiSdiWebhookEvent } from "./types";

export const buildWebhookSignature = (rawBody: string, secret: string): string =>
  createHmac("sha256", secret).update(rawBody).digest("hex");

export const verifyWebhookSignature = (
  rawBody: string,
  providedSignature: string,
  secret: string
): boolean => {
  const expectedSignature = buildWebhookSignature(rawBody, secret);
  const left = Buffer.from(expectedSignature, "hex");
  const right = Buffer.from(providedSignature, "hex");

  if (left.length !== right.length) {
    return false;
  }

  return timingSafeEqual(left, right);
};

export const parseWebhookEvent = (rawBody: string): OpenApiSdiWebhookEvent => {
  const json = JSON.parse(rawBody) as Record<string, unknown>;

  return {
    event: String(json.event || "unknown"),
    invoiceId: typeof json.invoiceId === "string" ? json.invoiceId : undefined,
    status: typeof json.status === "string" ? json.status : undefined,
    timestamp: typeof json.timestamp === "string" ? json.timestamp : undefined,
    payload: json,
  };
};
