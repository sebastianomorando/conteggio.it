import type {
  OpenApiSdiClientConfig,
  OpenApiSdiCreateInvoiceInput,
  OpenApiSdiInvoiceFileResponse,
  OpenApiSdiSendInvoiceResponse,
  OpenApiSdiWebhookConfig,
} from "./types";

export class OpenApiSdiClient {
  private readonly apiKey: string;
  private readonly baseUrl: string;

  constructor(config: OpenApiSdiClientConfig) {
    this.apiKey = config.apiKey;
    this.baseUrl = config.baseUrl || "https://api.openapi.com";
  }

  async createInvoiceFile(
    payload: OpenApiSdiCreateInvoiceInput
  ): Promise<OpenApiSdiInvoiceFileResponse> {
    return this.request<OpenApiSdiInvoiceFileResponse>("/sdi/invoices/files", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  async createAndSendInvoice(
    payload: OpenApiSdiCreateInvoiceInput
  ): Promise<OpenApiSdiSendInvoiceResponse> {
    return this.request<OpenApiSdiSendInvoiceResponse>(
      "/sdi/invoices/create-and-send",
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    );
  }

  async getInvoiceFile(fileId: string): Promise<OpenApiSdiInvoiceFileResponse> {
    return this.request<OpenApiSdiInvoiceFileResponse>(`/sdi/invoices/files/${fileId}`, {
      method: "GET",
    });
  }

  async sendInvoiceFile(fileId: string): Promise<OpenApiSdiSendInvoiceResponse> {
    return this.request<OpenApiSdiSendInvoiceResponse>(
      `/sdi/invoices/files/${fileId}/send`,
      {
        method: "POST",
      }
    );
  }

  async listWebhooks(): Promise<OpenApiSdiWebhookConfig[]> {
    return this.request<OpenApiSdiWebhookConfig[]>("/webhooks", {
      method: "GET",
    });
  }

  private async request<T>(path: string, init: RequestInit): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
        ...(init.headers || {}),
      },
    });

    const contentType = response.headers.get("content-type") || "";
    const isJson = contentType.includes("application/json");
    const body = isJson ? await response.json() : await response.text();

    if (!response.ok) {
      throw new Error(
        `OpenAPI SDI request failed (${response.status} ${response.statusText}): ${JSON.stringify(body)}`
      );
    }

    if (!isJson) {
      return { raw: body } as T;
    }

    return body as T;
  }
}
