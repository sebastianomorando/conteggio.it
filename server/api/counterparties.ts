import { db } from "../../db/client";
import Session from "../../entities/Session";
import app from "../app";

interface CounterpartyApiRow {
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

const normalizeText = (value: string | null | undefined): string =>
  (value || "").trim().toLowerCase();

const buildKey = (row: CounterpartyApiRow): string => {
  const byVat = normalizeText(row.vat_code);
  if (byVat) {
    return `vat:${byVat}`;
  }

  return [
    "name",
    normalizeText(row.name),
    normalizeText(row.city),
    normalizeText(row.street),
  ].join("|");
};

app.get(
  "/api/counterparties",
  async (req: Bun.BunRequest<"/api/counterparties">) => {
    const session = await Session.getFromRequest(req);
    if (!session) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const url = new URL(req.url);
    const q = (url.searchParams.get("q") || "").trim();
    const role = (url.searchParams.get("role") || "").trim();
    const companyId = (url.searchParams.get("companyId") || "").trim();
    const companyIdFilter = companyId || null;

    const requestedLimit = Number(url.searchParams.get("limit") || "30");
    const limit = Number.isFinite(requestedLimit)
      ? Math.max(1, Math.min(100, Math.trunc(requestedLimit)))
      : 30;

    const isSupplierOnly = role === "supplier";
    const isCustomerOnly = role === "customer";

    const draftRows = await db<CounterpartyApiRow[]>`
      SELECT
        id,
        company_id,
        name,
        vat_code,
        tax_code,
        street,
        city,
        zip_code,
        province,
        country_code,
        is_supplier,
        is_customer,
        source,
        updated_at::text
      FROM counterparties
      WHERE user_id = ${session.userId}::uuid
        AND (${q} = '' OR name ILIKE ${`%${q}%`} OR COALESCE(vat_code, '') ILIKE ${`%${q}%`} OR COALESCE(city, '') ILIKE ${`%${q}%`})
        AND (${companyIdFilter}::uuid IS NULL OR company_id = ${companyIdFilter}::uuid)
        AND (${isSupplierOnly} = false OR is_supplier = true)
        AND (${isCustomerOnly} = false OR is_customer = true)
      ORDER BY updated_at DESC
      LIMIT ${Math.max(limit * 2, 50)}
    `;

    const companyRows = await db<CounterpartyApiRow[]>`
      SELECT
        c.id,
        c.id AS company_id,
        c.name,
        c.vat_code,
        c.tax_code,
        NULL::varchar AS street,
        NULL::varchar AS city,
        NULL::varchar AS zip_code,
        NULL::varchar AS province,
        NULL::varchar AS country_code,
        true AS is_supplier,
        true AS is_customer,
        'company'::varchar AS source,
        c.updated_at::text
      FROM company_users cu
      INNER JOIN companies c ON c.id = cu.company_id
      WHERE cu.user_id = ${session.userId}::uuid
        AND (${q} = '' OR c.name ILIKE ${`%${q}%`} OR COALESCE(c.vat_code, '') ILIKE ${`%${q}%`})
        AND (${companyIdFilter}::uuid IS NULL OR c.id = ${companyIdFilter}::uuid)
      ORDER BY c.updated_at DESC
      LIMIT ${Math.max(limit, 20)}
    `;

    const merged = new Map<string, CounterpartyApiRow>();

    [...draftRows, ...companyRows].forEach((row) => {
      const key = buildKey(row);
      if (!merged.has(key)) {
        merged.set(key, row);
        return;
      }

      const existing = merged.get(key)!;
      if (new Date(row.updated_at).getTime() > new Date(existing.updated_at).getTime()) {
        merged.set(key, row);
      }
    });

    const result = Array.from(merged.values())
      .sort(
        (left, right) =>
          new Date(right.updated_at).getTime() - new Date(left.updated_at).getTime()
      )
      .slice(0, limit);

    return Response.json(result);
  }
);
