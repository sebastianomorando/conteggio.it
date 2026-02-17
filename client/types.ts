export interface AuthUserProfile {
  id: string;
  username: string;
  email: string;
  role: "user" | "admin";
  is_active: boolean;
  default_company_id: string | null;
  default_company_name: string | null;
}

export interface LoginResponse {
  message: string;
}

export interface RegisterResponse {
  id: string;
  username: string;
  email: string;
  message: string;
}

export interface ApiTokenResponse {
  api_token: string | null;
}

export interface CompanySummary {
  id: string;
  name: string;
  role: "owner" | "admin" | "member";
  vat_code: string | null;
  tax_code: string | null;
  is_default: boolean;
}

export interface CounterpartyRecord {
  id: string;
  company_id: string | null;
  name: string;
  vat_code: string | null;
  tax_code: string | null;
  street: string | null;
  city: string | null;
  zip_code: string | null;
  province: string | null;
  country_code: string | null;
  is_supplier: boolean;
  is_customer: boolean;
  source: "manual" | "invoice-draft" | "company-sync" | "company";
  updated_at: string;
}

export type InvoiceDraftStatus = "draft" | "validated" | "ready-to-send" | "sent";

export interface InvoiceValidationError {
  field: string;
  message: string;
}

export interface InvoiceDraft {
  id: string;
  company_id: string;
  status: InvoiceDraftStatus;
  payload: unknown;
  validation_errors: InvoiceValidationError[];
  created_at: string;
  updated_at: string;
}
