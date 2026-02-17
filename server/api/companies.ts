import { db } from "../../db/client";
import Session from "../../entities/Session";
import app from "../app";

app.get("/api/companies", async (req: Bun.BunRequest<"/api/companies">) => {
  const session = await Session.getFromRequest(req);
  if (!session) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rows = await db<
    {
      id: string;
      name: string;
      role: string;
      vat_code: string | null;
      tax_code: string | null;
      is_default: boolean;
    }[]
  >`
    SELECT
      c.id,
      c.name,
      cu.role,
      c.vat_code,
      c.tax_code,
      (u.default_company_id = c.id) AS is_default
    FROM company_users cu
    INNER JOIN companies c ON c.id = cu.company_id
    INNER JOIN users u ON u.id = cu.user_id
    WHERE cu.user_id = ${session.userId}::uuid
    ORDER BY c.name ASC
  `;

  return Response.json(rows);
});

app.post("/api/companies", async (req: Bun.BunRequest<"/api/companies">) => {
  const session = await Session.getFromRequest(req);
  if (!session) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await req.json()) as {
      name?: string;
      vat_code?: string;
      tax_code?: string;
    };

    const name = body.name?.trim();
    if (!name) {
      return Response.json({ error: "Nome azienda obbligatorio" }, { status: 400 });
    }

    const companyId = Bun.randomUUIDv7();

    await db`BEGIN`;

    await db`INSERT INTO companies ${db({
      id: companyId,
      name,
      vat_code: body.vat_code?.trim() || null,
      tax_code: body.tax_code?.trim() || null,
      owner_user_id: session.userId,
      created_at: new Date(),
      updated_at: new Date(),
    })}`;

    await db`INSERT INTO company_users ${db({
      id: Bun.randomUUIDv7(),
      company_id: companyId,
      user_id: session.userId,
      role: "owner",
      created_at: new Date(),
      updated_at: new Date(),
    })}`;

    const userRows = await db<{ default_company_id: string | null }[]>`
      SELECT default_company_id
      FROM users
      WHERE id = ${session.userId}::uuid
      LIMIT 1
    `;

    if (!userRows[0]?.default_company_id) {
      await db`UPDATE users SET default_company_id = ${companyId}, date_updated = ${new Date()} WHERE id = ${session.userId}::uuid`;
    }

    await db`COMMIT`;

    return Response.json({ id: companyId, name }, { status: 201 });
  } catch (error) {
    try {
      await db`ROLLBACK`;
    } catch {
      // Ignoriamo rollback senza transazione.
    }

    const message = error instanceof Error ? error.message : "Creazione azienda fallita";
    return Response.json({ error: message }, { status: 400 });
  }
});

app.post(
  "/api/companies/default",
  async (req: Bun.BunRequest<"/api/companies/default">) => {
    const session = await Session.getFromRequest(req);
    if (!session) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
      const body = (await req.json()) as { companyId?: string };
      if (!body.companyId) {
        return Response.json({ error: "companyId obbligatorio" }, { status: 400 });
      }

      const membership = await db`
        SELECT 1
        FROM company_users
        WHERE user_id = ${session.userId}::uuid AND company_id = ${body.companyId}::uuid
        LIMIT 1
      `;

      if (membership.length === 0) {
        return Response.json({ error: "Azienda non associata all'utente" }, { status: 404 });
      }

      await db`UPDATE users SET default_company_id = ${body.companyId}::uuid, date_updated = ${new Date()} WHERE id = ${session.userId}::uuid`;
      return Response.json({ message: "Azienda predefinita aggiornata" });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Aggiornamento fallito";
      return Response.json({ error: message }, { status: 400 });
    }
  }
);
