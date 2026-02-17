import { db } from "../../db/client";
import type {
  FatturaElettronicaPayload,
  FatturaParty,
} from "../../domain/fatturapa/types";
import { validateFatturaElettronica } from "../../domain/fatturapa/validators";
import Session from "../../entities/Session";
import app from "../app";

type InvoiceDraftStatus = "draft" | "validated" | "ready-to-send" | "sent";

interface InvoiceDraftRow {
  id: string;
  company_id: string;
  status: InvoiceDraftStatus;
  payload: unknown;
  validation_errors: unknown;
  created_at: Date | string;
  updated_at: Date | string;
}

interface InvoiceValidationError {
  field: string;
  message: string;
}

const ALLOWED_STATUSES: readonly InvoiceDraftStatus[] = [
  "draft",
  "validated",
  "ready-to-send",
  "sent",
];

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const isUuid = (value: string): boolean => UUID_PATTERN.test(value);

const parseStoredJson = <T>(value: unknown, fallback: T): T => {
  if (typeof value === "string") {
    try {
      return JSON.parse(value) as T;
    } catch {
      return fallback;
    }
  }

  if (value === null || value === undefined) {
    return fallback;
  }

  return value as T;
};

const toIsoString = (value: Date | string): string => new Date(value).toISOString();

const isInvoicePayload = (value: unknown): value is FatturaElettronicaPayload => {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }

  const row = value as Record<string, unknown>;
  return (
    !!row.transmissionData &&
    !!row.supplier &&
    !!row.customer &&
    !!row.generalData &&
    Array.isArray(row.lineItems)
  );
};

const isInvoiceDraftStatus = (status: string): status is InvoiceDraftStatus =>
  (ALLOWED_STATUSES as readonly string[]).includes(status);

const isInvoiceValidationError = (value: unknown): value is InvoiceValidationError => {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }

  const row = value as Record<string, unknown>;
  return typeof row.field === "string" && typeof row.message === "string";
};

const resolveCompanyId = async (
  userId: string,
  requestedCompanyId?: string
): Promise<string | null> => {
  if (requestedCompanyId) {
    if (!isUuid(requestedCompanyId)) {
      throw new Error("companyId non valido");
    }

    const membershipRows = await db`
      SELECT 1
      FROM company_users
      WHERE user_id = ${userId}::uuid
        AND company_id = ${requestedCompanyId}::uuid
      LIMIT 1
    `;

    if (membershipRows.length === 0) {
      throw new Error("Azienda non associata all'utente");
    }

    return requestedCompanyId;
  }

  const profileRows = await db<{ default_company_id: string | null }[]>`
    SELECT default_company_id
    FROM users
    WHERE id = ${userId}::uuid
    LIMIT 1
  `;

  if (profileRows[0]?.default_company_id) {
    return profileRows[0].default_company_id;
  }

  const membershipRows = await db<{ company_id: string }[]>`
    SELECT company_id
    FROM company_users
    WHERE user_id = ${userId}::uuid
    ORDER BY created_at ASC
    LIMIT 1
  `;

  return membershipRows[0]?.company_id || null;
};

const toNormalizedText = (value: string | null | undefined): string | null => {
  if (!value) {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
};

const upsertCounterparty = async (input: {
  userId: string;
  companyId: string;
  role: "supplier" | "customer";
  party: FatturaParty;
}): Promise<void> => {
  const name = toNormalizedText(input.party.companyName);
  if (!name) {
    return;
  }

  const vatCode = toNormalizedText(input.party.vatCode);
  const taxCode = toNormalizedText(input.party.taxCode);
  const street = toNormalizedText(input.party.address.street);
  const city = toNormalizedText(input.party.address.city);
  const zipCode = toNormalizedText(input.party.address.zipCode);
  const province = toNormalizedText(input.party.address.province);
  const countryCode = toNormalizedText(input.party.address.countryCode);

  const existingRows = vatCode
    ? await db<{ id: string; is_supplier: boolean; is_customer: boolean }[]>`
        SELECT id, is_supplier, is_customer
        FROM counterparties
        WHERE user_id = ${input.userId}::uuid
          AND company_id = ${input.companyId}::uuid
          AND vat_code = ${vatCode}
        LIMIT 1
      `
    : await db<{ id: string; is_supplier: boolean; is_customer: boolean }[]>`
        SELECT id, is_supplier, is_customer
        FROM counterparties
        WHERE user_id = ${input.userId}::uuid
          AND company_id = ${input.companyId}::uuid
          AND lower(name) = lower(${name})
        LIMIT 1
      `;

  const now = new Date();
  const nextRoleFlags = {
    is_supplier: input.role === "supplier",
    is_customer: input.role === "customer",
  };

  if (existingRows.length > 0) {
    const existing = existingRows[0]!;

    await db`
      UPDATE counterparties
      SET ${db({
        name,
        vat_code: vatCode,
        tax_code: taxCode,
        street,
        city,
        zip_code: zipCode,
        province,
        country_code: countryCode,
        is_supplier: existing.is_supplier || nextRoleFlags.is_supplier,
        is_customer: existing.is_customer || nextRoleFlags.is_customer,
        source: "invoice-draft",
        updated_at: now,
      })}
      WHERE id = ${existing.id}::uuid
    `;

    return;
  }

  await db`INSERT INTO counterparties ${db({
    id: Bun.randomUUIDv7(),
    user_id: input.userId,
    company_id: input.companyId,
    name,
    vat_code: vatCode,
    tax_code: taxCode,
    street,
    city,
    zip_code: zipCode,
    province,
    country_code: countryCode,
    is_supplier: nextRoleFlags.is_supplier,
    is_customer: nextRoleFlags.is_customer,
    source: "invoice-draft",
    created_at: now,
    updated_at: now,
  })}`;
};

const persistCounterpartiesForPayload = async (input: {
  userId: string;
  companyId: string;
  payload: FatturaElettronicaPayload;
}): Promise<void> => {
  await upsertCounterparty({
    userId: input.userId,
    companyId: input.companyId,
    role: "supplier",
    party: input.payload.supplier,
  });

  await upsertCounterparty({
    userId: input.userId,
    companyId: input.companyId,
    role: "customer",
    party: input.payload.customer,
  });
};

const mapDraftRow = (row: InvoiceDraftRow) => {
  const parsedValidationErrors = parseStoredJson<unknown>(row.validation_errors, []);

  return {
    id: row.id,
    company_id: row.company_id,
    status: row.status,
    payload: parseStoredJson<unknown>(row.payload, null),
    validation_errors: Array.isArray(parsedValidationErrors)
      ? parsedValidationErrors.filter(isInvoiceValidationError)
      : [],
    created_at: toIsoString(row.created_at),
    updated_at: toIsoString(row.updated_at),
  };
};

app.get(
  "/api/invoices/drafts",
  async (req: Bun.BunRequest<"/api/invoices/drafts">) => {
    const session = await Session.getFromRequest(req);
    if (!session) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const url = new URL(req.url);
    const requestedLimit = Number(url.searchParams.get("limit") || "50");
    const limit = Number.isFinite(requestedLimit)
      ? Math.max(1, Math.min(100, Math.trunc(requestedLimit)))
      : 50;

    const rows = await db<InvoiceDraftRow[]>`
      SELECT id, company_id, status, payload, validation_errors, created_at, updated_at
      FROM invoice_drafts
      WHERE user_id = ${session.userId}::uuid
      ORDER BY updated_at DESC
      LIMIT ${limit}
    `;

    return Response.json(rows.map(mapDraftRow));
  }
);

app.post(
  "/api/invoices/drafts",
  async (req: Bun.BunRequest<"/api/invoices/drafts">) => {
    const session = await Session.getFromRequest(req);
    if (!session) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
      const body = (await req.json()) as {
        payload?: unknown;
        companyId?: string;
        status?: string;
      };

      if (!isInvoicePayload(body.payload)) {
        return Response.json(
          { error: "payload FatturaPA non valido o incompleto" },
          { status: 400 }
        );
      }

      const companyId = await resolveCompanyId(session.userId, body.companyId);
      if (!companyId) {
        return Response.json(
          { error: "Nessuna azienda associata: impossibile creare la bozza" },
          { status: 400 }
        );
      }

      const validationErrors = validateFatturaElettronica(body.payload);

      let requestedStatus: InvoiceDraftStatus | undefined;
      if (body.status !== undefined) {
        if (!isInvoiceDraftStatus(body.status)) {
          return Response.json({ error: "status non valido" }, { status: 400 });
        }

        requestedStatus = body.status;
      }

      const status: InvoiceDraftStatus =
        requestedStatus ?? (validationErrors.length === 0 ? "validated" : "draft");

      if (
        validationErrors.length > 0 &&
        (status === "validated" || status === "ready-to-send" || status === "sent")
      ) {
        return Response.json(
          {
            error:
              "Impossibile usare uno status avanzato con payload non valido: correggere gli errori prima.",
            validationErrors,
          },
          { status: 400 }
        );
      }

      const now = new Date();
      const draftId = Bun.randomUUIDv7();

      const insertedRows = await db<InvoiceDraftRow[]>`
        INSERT INTO invoice_drafts ${db({
          id: draftId,
          user_id: session.userId,
          company_id: companyId,
          status,
          payload: JSON.stringify(body.payload),
          validation_errors:
            validationErrors.length > 0 ? JSON.stringify(validationErrors) : null,
          created_at: now,
          updated_at: now,
        })}
        RETURNING id, company_id, status, payload, validation_errors, created_at, updated_at
      `;

      try {
        await persistCounterpartiesForPayload({
          userId: session.userId,
          companyId,
          payload: body.payload,
        });
      } catch (error) {
        console.warn("Persistenza controparti saltata:", error);
      }

      return Response.json(mapDraftRow(insertedRows[0]!), { status: 201 });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Creazione bozza fattura fallita";
      return Response.json({ error: message }, { status: 400 });
    }
  }
);

app.put(
  "/api/invoices/drafts",
  async (req: Bun.BunRequest<"/api/invoices/drafts">) => {
    const session = await Session.getFromRequest(req);
    if (!session) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
      const body = (await req.json()) as {
        id?: string;
        payload?: unknown;
        companyId?: string;
        status?: string;
      };

      if (!body.id || !isUuid(body.id)) {
        return Response.json({ error: "id bozza non valido" }, { status: 400 });
      }

      const existingRows = await db<InvoiceDraftRow[]>`
        SELECT id, company_id, status, payload, validation_errors, created_at, updated_at
        FROM invoice_drafts
        WHERE id = ${body.id}::uuid
          AND user_id = ${session.userId}::uuid
        LIMIT 1
      `;

      const existing = existingRows[0];
      if (!existing) {
        return Response.json({ error: "Bozza non trovata" }, { status: 404 });
      }

      const currentPayload = parseStoredJson<FatturaElettronicaPayload | null>(
        existing.payload,
        null
      );

      if (!currentPayload || !isInvoicePayload(currentPayload)) {
        return Response.json(
          { error: "Bozza corrotta: payload non leggibile" },
          { status: 500 }
        );
      }

      let nextPayload = currentPayload;
      if (body.payload !== undefined) {
        if (!isInvoicePayload(body.payload)) {
          return Response.json(
            { error: "payload FatturaPA non valido o incompleto" },
            { status: 400 }
          );
        }
        nextPayload = body.payload;
      }

      const validationErrors = validateFatturaElettronica(nextPayload);

      let requestedStatus: InvoiceDraftStatus | undefined;
      if (body.status !== undefined) {
        if (!isInvoiceDraftStatus(body.status)) {
          return Response.json({ error: "status non valido" }, { status: 400 });
        }

        requestedStatus = body.status;
      }

      const nextStatus: InvoiceDraftStatus =
        requestedStatus ?? (validationErrors.length === 0 ? "validated" : "draft");

      if (
        validationErrors.length > 0 &&
        (nextStatus === "validated" ||
          nextStatus === "ready-to-send" ||
          nextStatus === "sent")
      ) {
        return Response.json(
          {
            error:
              "Impossibile usare uno status avanzato con payload non valido: correggere gli errori prima.",
            validationErrors,
          },
          { status: 400 }
        );
      }

      const companyId =
        body.companyId !== undefined
          ? await resolveCompanyId(session.userId, body.companyId)
          : existing.company_id;

      if (!companyId) {
        return Response.json({ error: "companyId non valido" }, { status: 400 });
      }

      const updatedRows = await db<InvoiceDraftRow[]>`
        UPDATE invoice_drafts
        SET ${db({
          company_id: companyId,
          status: nextStatus,
          payload: JSON.stringify(nextPayload),
          validation_errors:
            validationErrors.length > 0 ? JSON.stringify(validationErrors) : null,
          updated_at: new Date(),
        })}
        WHERE id = ${body.id}::uuid
          AND user_id = ${session.userId}::uuid
        RETURNING id, company_id, status, payload, validation_errors, created_at, updated_at
      `;

      try {
        await persistCounterpartiesForPayload({
          userId: session.userId,
          companyId,
          payload: nextPayload,
        });
      } catch (error) {
        console.warn("Persistenza controparti saltata:", error);
      }

      return Response.json(mapDraftRow(updatedRows[0]!));
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Aggiornamento bozza fattura fallito";
      return Response.json({ error: message }, { status: 400 });
    }
  }
);

app.delete(
  "/api/invoices/drafts",
  async (req: Bun.BunRequest<"/api/invoices/drafts">) => {
    const session = await Session.getFromRequest(req);
    if (!session) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const url = new URL(req.url);
    const id = url.searchParams.get("id")?.trim();

    if (!id || !isUuid(id)) {
      return Response.json({ error: "id bozza non valido" }, { status: 400 });
    }

    const deleted = await db<{ id: string }[]>`
      DELETE FROM invoice_drafts
      WHERE id = ${id}::uuid
        AND user_id = ${session.userId}::uuid
      RETURNING id
    `;

    if (deleted.length === 0) {
      return Response.json({ error: "Bozza non trovata" }, { status: 404 });
    }

    return Response.json({ message: "Bozza eliminata", id });
  }
);
