import app from "../app";

app.get("/api/health", () => Response.json({ ok: true, service: "conteggio.it" }));
