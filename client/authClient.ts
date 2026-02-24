import type {
  ApiTokenResponse,
  AuthUserProfile,
  CompanySummary,
  CounterpartyRecord,
  InvoiceDraft,
  InvoiceDraftStatus,
  LoginResponse,
  RegisterResponse,
} from "./types";

export class AuthClient {
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;

  constructor(baseUrl: string = "", fetchImpl: typeof fetch = fetch) {
    this.baseUrl = baseUrl;
    this.fetchImpl = fetchImpl.bind(globalThis);
  }

  async login(username: string, password: string): Promise<LoginResponse> {
    return this.request<LoginResponse>("/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    });
  }

  async register(input: {
    username: string;
    email: string;
    password: string;
  }): Promise<RegisterResponse> {
    return this.request<RegisterResponse>("/register", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  async logout(): Promise<{ message: string }> {
    return this.request<{ message: string }>("/logout", {
      method: "POST",
    });
  }

  async getProfile(): Promise<AuthUserProfile> {
    return this.request<AuthUserProfile>("/api/profile", {
      method: "GET",
    });
  }

  async getApiToken(): Promise<ApiTokenResponse> {
    return this.request<ApiTokenResponse>("/api/token", {
      method: "GET",
    });
  }

  async generateApiToken(): Promise<ApiTokenResponse> {
    return this.request<ApiTokenResponse>("/api/token/generate", {
      method: "POST",
    });
  }

  async revokeApiToken(): Promise<{ message: string }> {
    return this.request<{ message: string }>("/api/token/revoke", {
      method: "POST",
    });
  }

  async listCompanies(): Promise<CompanySummary[]> {
    return this.request<CompanySummary[]>("/api/companies", {
      method: "GET",
    });
  }

  async createCompany(input: {
    name: string;
    vat_code?: string;
    tax_code?: string;
  }): Promise<{ id: string; name: string }> {
    return this.request<{ id: string; name: string }>("/api/companies", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  async setDefaultCompany(companyId: string): Promise<{ message: string }> {
    return this.request<{ message: string }>("/api/companies/default", {
      method: "POST",
      body: JSON.stringify({ companyId }),
    });
  }

  async listCounterparties(input?: {
    q?: string;
    role?: "supplier" | "customer";
    companyId?: string;
    limit?: number;
  }): Promise<CounterpartyRecord[]> {
    const params = new URLSearchParams();

    if (input?.q) {
      params.set("q", input.q);
    }

    if (input?.role) {
      params.set("role", input.role);
    }

    if (input?.companyId) {
      params.set("companyId", input.companyId);
    }

    if (input?.limit !== undefined) {
      const safeLimit = Math.max(1, Math.min(100, Math.trunc(input.limit)));
      params.set("limit", String(safeLimit));
    }

    const query = params.toString();
    return this.request<CounterpartyRecord[]>(
      query ? `/api/counterparties?${query}` : "/api/counterparties",
      {
        method: "GET",
      }
    );
  }

  async listInvoiceDrafts(limit: number = 50): Promise<InvoiceDraft[]> {
    const safeLimit = Math.max(1, Math.min(100, Math.trunc(limit)));
    return this.request<InvoiceDraft[]>(`/api/invoices/drafts?limit=${safeLimit}`, {
      method: "GET",
    });
  }

  async createInvoiceDraft(input: {
    payload: unknown;
    companyId?: string;
    status?: InvoiceDraftStatus;
  }): Promise<InvoiceDraft> {
    return this.request<InvoiceDraft>("/api/invoices/drafts", {
      method: "POST",
      body: JSON.stringify(input),
    });
  }

  async updateInvoiceDraft(input: {
    id: string;
    payload?: unknown;
    companyId?: string;
    status?: InvoiceDraftStatus;
  }): Promise<InvoiceDraft> {
    return this.request<InvoiceDraft>("/api/invoices/drafts", {
      method: "PUT",
      body: JSON.stringify(input),
    });
  }

  async deleteInvoiceDraft(id: string): Promise<{ message: string; id: string }> {
    const encodedId = encodeURIComponent(id);
    return this.request<{ message: string; id: string }>(
      `/api/invoices/drafts?id=${encodedId}`,
      {
        method: "DELETE",
      }
    );
  }

  private async request<T>(path: string, init: RequestInit): Promise<T> {
    const response = await this.fetchImpl(`${this.baseUrl}${path}`, {
      ...init,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(init.headers || {}),
      },
    });

    const contentType = response.headers.get("content-type") || "";
    const isJson = contentType.includes("application/json");
    const body = isJson ? await response.json() : await response.text();

    if (!response.ok) {
      throw new Error(
        `Auth request failed (${response.status} ${response.statusText}): ${JSON.stringify(body)}`
      );
    }

    return body as T;
  }
}
