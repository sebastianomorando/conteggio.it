import { describe, expect, it } from "bun:test";
import { buildFatturaElettronicaXml } from "../domain/fatturapa/xmlBuilder";
import { createFatturaOrdinariaTemplate } from "../templates/fatturapa/ordinaria";

describe("buildFatturaElettronicaXml", () => {
  it("builds xml containing required root nodes", () => {
    const payload = createFatturaOrdinariaTemplate();
    const xml = buildFatturaElettronicaXml(payload);

    expect(xml).toContain('<p:FatturaElettronica versione="FPR12"');
    expect(xml).toContain("<FatturaElettronicaHeader>");
    expect(xml).toContain("<FatturaElettronicaBody>");

    const headerIndex = xml.indexOf("<FatturaElettronicaHeader>");
    const bodyIndex = xml.indexOf("<FatturaElettronicaBody>");
    expect(headerIndex).toBeLessThan(bodyIndex);
  });

  it("throws on invalid recipient code length", () => {
    const payload = createFatturaOrdinariaTemplate();
    payload.transmissionData.recipientCode = "123";

    expect(() => buildFatturaElettronicaXml(payload)).toThrow(
      "CodiceDestinatario deve avere 7 caratteri"
    );
  });
});
