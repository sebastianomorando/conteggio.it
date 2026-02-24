import { db } from "../../db/client";
import Session from "../../entities/Session";
import User from "../../entities/User";
import app from "../app";

const ensureAdminUser = async (userId: string): Promise<Response | null> => {
  const rows = await db<{ role: "admin" | "user" }[]>`
    SELECT role
    FROM users
    WHERE id = ${userId}::uuid
    LIMIT 1
  `;

  const role = rows[0]?.role;
  if (!role) {
    return Response.json({ error: "Utente non trovato" }, { status: 404 });
  }

  if (role !== "admin") {
    return Response.json(
      { error: "Permessi insufficienti: funzione riservata ad admin" },
      { status: 403 }
    );
  }

  return null;
};

app.get("/api/token", async (req: Bun.BunRequest<"/api/token">) => {
  const session = await Session.getFromRequest(req);
  if (!session) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const adminError = await ensureAdminUser(session.userId);
  if (adminError) {
    return adminError;
  }

  const rows = await db<{ api_token: string | null }[]>`
    SELECT api_token
    FROM users
    WHERE id = ${session.userId}::uuid
    LIMIT 1
  `;

  return Response.json({ api_token: rows[0]?.api_token || null });
});

app.post("/api/token/generate", async (req: Bun.BunRequest<"/api/token/generate">) => {
  const session = await Session.getFromRequest(req);
  if (!session) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const adminError = await ensureAdminUser(session.userId);
  if (adminError) {
    return adminError;
  }

  const user = await User.getById(session.userId);
  if (!user) {
    return Response.json({ error: "Utente non trovato" }, { status: 404 });
  }

  const token = await user.generateNewApiToken();
  return Response.json({ api_token: token, message: "Token generato" });
});

app.post("/api/token/revoke", async (req: Bun.BunRequest<"/api/token/revoke">) => {
  const session = await Session.getFromRequest(req);
  if (!session) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const adminError = await ensureAdminUser(session.userId);
  if (adminError) {
    return adminError;
  }

  const user = await User.getById(session.userId);
  if (!user) {
    return Response.json({ error: "Utente non trovato" }, { status: 404 });
  }

  await user.revokeApiToken();
  return Response.json({ message: "Token revocato" });
});
