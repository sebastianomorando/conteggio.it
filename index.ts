import app from "./server/app";
import client from "./client/index.html";
import "./server/index";

export { ContabilitaApp } from "./App";
export { db, pingDatabase } from "./db/client";
export { buildFatturaElettronicaXml } from "./domain/fatturapa/xmlBuilder";
export { validateFatturaElettronica } from "./domain/fatturapa/validators";
export { default as User } from "./entities/User";
export { default as Session } from "./entities/Session";
export { listFeatureDefinitions, getFeatureDefinition } from "./features/registry/modules";
export { OpenApiSdiClient } from "./integrations/openapi-sdi/client";
export { mapFatturaPayloadToOpenApiSdi } from "./integrations/openapi-sdi/mapper";
export { AuthClient } from "./client/authClient";
export { createTemplate } from "./templates";

app.bundle("/*", client);

if (import.meta.main) {
  app.listen();
}

export default app;
