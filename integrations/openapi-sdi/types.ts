export interface OpenApiSdiInvoiceLineInput {
  description: string;
  quantity: number;
  unitPrice: number;
  vatRate: number;
}

export interface OpenApiSdiCreateInvoiceInput {
  countryCode: string;
  vatCode: string;
  companyName: string;
  taxCode?: string;
  taxRegime?: string;
  addressStreet: string;
  addressPostalCode: string;
  addressCity: string;
  addressProvince?: string;
  recipientCode: string;
  recipientPec?: string;
  customerCountryCode: string;
  customerVatCode: string;
  customerCompanyName: string;
  customerAddressStreet: string;
  customerAddressPostalCode: string;
  customerAddressCity: string;
  customerAddressProvince?: string;
  invoiceDate: string;
  invoiceNumber: string;
  invoiceType: string;
  invoiceCurrency: string;
  invoiceTotalAmount: number;
  items: OpenApiSdiInvoiceLineInput[];
}

export interface OpenApiSdiInvoiceFileResponse {
  id: string;
  status?: string;
  filename?: string;
  createdAt?: string;
  raw?: unknown;
}

export interface OpenApiSdiSendInvoiceResponse {
  id: string;
  status: string;
  transmittedAt?: string;
  raw?: unknown;
}

export interface OpenApiSdiWebhookConfig {
  id: string;
  endpoint: string;
  events?: string[];
  active?: boolean;
}

export interface OpenApiSdiClientConfig {
  apiKey: string;
  baseUrl?: string;
}

export interface OpenApiSdiWebhookEvent {
  event: string;
  invoiceId?: string;
  status?: string;
  timestamp?: string;
  payload: unknown;
}
