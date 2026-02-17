import { db } from "../../db/client";
import Session from "../../entities/Session";
import User from "../../entities/User";
import app from "../app";

app.get("/api/token", async (req: Bun.BunRequest<"/api/token">) => {
  const session = await Session.getFromRequest(req);
  if (!session) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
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

  const user = await User.getById(session.userId);
  if (!user) {
    return Response.json({ error: "Utente non trovato" }, { status: 404 });
  }

  await user.revokeApiToken();
  return Response.json({ message: "Token revocato" });
});
