import type { FatturaElettronicaPayload } from "../domain/fatturapa/types";

export interface OpenApiSdiConfig {
  baseUrl: string;
  apiKey?: string;
  webhookSecret?: string;
}

export type InvoiceDraftStatus = "draft" | "validated" | "ready-to-send" | "sent";

export interface InvoiceDraft {
  id: string;
  createdAt: string;
  updatedAt: string;
  status: InvoiceDraftStatus;
  payload: FatturaElettronicaPayload;
}

export interface LedgerEntry {
  id: string;
  date: string;
  description: string;
  debit: number;
  credit: number;
  accountCode: string;
  sourceInvoiceId?: string;
}

export interface AppConfig {
  locale: "it-IT";
  defaultCurrency: "EUR";
  openApiSdi: OpenApiSdiConfig;
}
