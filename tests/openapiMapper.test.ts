import { describe, expect, it } from "bun:test";
import { createFatturaOrdinariaTemplate } from "../templates/fatturapa/ordinaria";
import { mapFatturaPayloadToOpenApiSdi } from "../integrations/openapi-sdi/mapper";

describe("mapFatturaPayloadToOpenApiSdi", () => {
  it("maps core invoice fields", () => {
    const payload = createFatturaOrdinariaTemplate();
    const mapped = mapFatturaPayloadToOpenApiSdi(payload);

    expect(mapped.companyName).toBe("ACME SRL");
    expect(mapped.customerCompanyName).toBe("Cliente SPA");
    expect(mapped.invoiceNumber).toBe("24/2026");
    expect(mapped.invoiceType).toBe("TD01");
    expect(mapped.items.length).toBe(1);
  });
});
