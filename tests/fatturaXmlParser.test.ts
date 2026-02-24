import { describe, expect, it } from "bun:test";
import { parseFatturaElettronicaXml } from "../domain/fatturapa/xmlParser";
import { buildFatturaElettronicaXml } from "../domain/fatturapa/xmlBuilder";
import { createFatturaOrdinariaTemplate } from "../templates/fatturapa/ordinaria";

describe("parseFatturaElettronicaXml", () => {
  it("parses a valid xml into FatturaPA payload", () => {
    const payload = createFatturaOrdinariaTemplate();
    payload.supplier.fiscalRegime = "RF19";
    payload.generalData.subject = "Import XML test";
    payload.lineItems = [
      {
        lineNumber: 1,
        description: "Prestazione forfettaria",
        quantity: 1,
        unitPrice: 100,
        totalPrice: 100,
        vatRate: 0,
        nature: "N2.2",
      },
    ];
    payload.generalData.totalAmount = 100;

    const xml = buildFatturaElettronicaXml(payload);
    const parsed = parseFatturaElettronicaXml(xml);

    expect(parsed.supplier.fiscalRegime).toBe("RF19");
    expect(parsed.generalData.subject).toContain("Import XML test");
    expect(parsed.lineItems.length).toBe(1);
    expect(parsed.lineItems[0]?.vatRate).toBe(0);
    expect(parsed.lineItems[0]?.nature).toBe("N2.2");
  });

  it("throws on malformed xml", () => {
    expect(() => parseFatturaElettronicaXml("<FatturaElettronica><x></FatturaElettronica")).toThrow(
      "XML non valido"
    );
  });

  it("parses supplier name when xml uses Nome + Cognome instead of Denominazione", () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<p:FatturaElettronica versione="FPR12" xmlns:p="http://ivaservizi.agenziaentrate.gov.it/docs/xsd/fatture/v1.2">
  <FatturaElettronicaHeader>
    <DatiTrasmissione>
      <IdTrasmittente><IdPaese>IT</IdPaese><IdCodice>01234567890</IdCodice></IdTrasmittente>
      <ProgressivoInvio>000000001</ProgressivoInvio>
      <FormatoTrasmissione>FPR12</FormatoTrasmissione>
      <CodiceDestinatario>0000000</CodiceDestinatario>
    </DatiTrasmissione>
    <CedentePrestatore>
      <DatiAnagrafici>
        <IdFiscaleIVA><IdPaese>IT</IdPaese><IdCodice>01234567890</IdCodice></IdFiscaleIVA>
        <Anagrafica><Nome>Mario</Nome><Cognome>Rossi</Cognome></Anagrafica>
        <RegimeFiscale>RF19</RegimeFiscale>
      </DatiAnagrafici>
      <Sede><Indirizzo>Via Roma 1</Indirizzo><CAP>20100</CAP><Comune>Milano</Comune><Nazione>IT</Nazione></Sede>
    </CedentePrestatore>
    <CessionarioCommittente>
      <DatiAnagrafici>
        <IdFiscaleIVA><IdPaese>IT</IdPaese><IdCodice>09876543210</IdCodice></IdFiscaleIVA>
        <Anagrafica><Denominazione>Cliente SPA</Denominazione></Anagrafica>
      </DatiAnagrafici>
      <Sede><Indirizzo>Via Verdi 5</Indirizzo><CAP>00100</CAP><Comune>Roma</Comune><Nazione>IT</Nazione></Sede>
    </CessionarioCommittente>
  </FatturaElettronicaHeader>
  <FatturaElettronicaBody>
    <DatiGenerali>
      <DatiGeneraliDocumento>
        <TipoDocumento>TD01</TipoDocumento>
        <Divisa>EUR</Divisa>
        <Data>2026-02-23</Data>
        <Numero>1</Numero>
        <ImportoTotaleDocumento>100.00</ImportoTotaleDocumento>
      </DatiGeneraliDocumento>
    </DatiGenerali>
    <DatiBeniServizi>
      <DettaglioLinee>
        <NumeroLinea>1</NumeroLinea>
        <Descrizione>Prestazione</Descrizione>
        <Quantita>1.00</Quantita>
        <PrezzoUnitario>100.00</PrezzoUnitario>
        <PrezzoTotale>100.00</PrezzoTotale>
        <AliquotaIVA>0.00</AliquotaIVA>
        <Natura>N2.2</Natura>
      </DettaglioLinee>
      <DatiRiepilogo>
        <AliquotaIVA>0.00</AliquotaIVA>
        <Natura>N2.2</Natura>
        <ImponibileImporto>100.00</ImponibileImporto>
        <Imposta>0.00</Imposta>
      </DatiRiepilogo>
    </DatiBeniServizi>
  </FatturaElettronicaBody>
</p:FatturaElettronica>`;

    const parsed = parseFatturaElettronicaXml(xml);
    expect(parsed.supplier.companyName).toBe("Mario Rossi");
  });
});
