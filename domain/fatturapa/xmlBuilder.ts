import {
  FATTURA_PA_DIGITAL_SIGNATURE_NAMESPACE,
  FATTURA_PA_NAMESPACE,
} from "./constants";
import type {
  DatiRiepilogoIva,
  FatturaElettronicaPayload,
  FatturaParty,
} from "./types";
import { validateFatturaElettronica } from "./validators";

const escapeXml = (value: string): string =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");

const formatDecimal = (value: number): string => value.toFixed(2);

const groupVatSummary = (payload: FatturaElettronicaPayload): DatiRiepilogoIva[] => {
  if (payload.vatSummary && payload.vatSummary.length > 0) {
    return payload.vatSummary;
  }

  const grouped = new Map<string, DatiRiepilogoIva>();

  payload.lineItems.forEach((line) => {
    const nature = line.nature;
    const key = `${line.vatRate}|${nature || ""}`;
    const row = grouped.get(key);
    const taxableAmount = line.totalPrice;
    const taxAmount = Number(((taxableAmount * line.vatRate) / 100).toFixed(2));

    if (!row) {
      grouped.set(key, {
        vatRate: line.vatRate,
        nature,
        taxableAmount,
        taxAmount,
      });
      return;
    }

    row.taxableAmount += taxableAmount;
    row.taxAmount += taxAmount;
  });

  return Array.from(grouped.values());
};

const renderParty = (tag: "CedentePrestatore" | "CessionarioCommittente", party: FatturaParty): string => {
  const address = party.address;
  const provinceNode = address.province ? `<Provincia>${escapeXml(address.province)}</Provincia>` : "";

  return [
    `<${tag}>`,
    "<DatiAnagrafici>",
    "<IdFiscaleIVA>",
    `<IdPaese>${escapeXml(party.vatCountryCode)}</IdPaese>`,
    `<IdCodice>${escapeXml(party.vatCode)}</IdCodice>`,
    "</IdFiscaleIVA>",
    party.taxCode ? `<CodiceFiscale>${escapeXml(party.taxCode)}</CodiceFiscale>` : "",
    "<Anagrafica>",
    `<Denominazione>${escapeXml(party.companyName)}</Denominazione>`,
    "</Anagrafica>",
    party.fiscalRegime ? `<RegimeFiscale>${party.fiscalRegime}</RegimeFiscale>` : "",
    "</DatiAnagrafici>",
    "<Sede>",
    `<Indirizzo>${escapeXml(address.street)}</Indirizzo>`,
    address.civicNumber ? `<NumeroCivico>${escapeXml(address.civicNumber)}</NumeroCivico>` : "",
    `<CAP>${escapeXml(address.zipCode)}</CAP>`,
    `<Comune>${escapeXml(address.city)}</Comune>`,
    provinceNode,
    `<Nazione>${escapeXml(address.countryCode)}</Nazione>`,
    "</Sede>",
    `</${tag}>`,
  ]
    .filter(Boolean)
    .join("");
};

export const buildFatturaElettronicaXml = (payload: FatturaElettronicaPayload): string => {
  const validationErrors = validateFatturaElettronica(payload);

  if (validationErrors.length > 0) {
    const message = validationErrors
      .map((error) => `${error.field}: ${error.message}`)
      .join("; ");
    throw new Error(`Payload FatturaPA non valido: ${message}`);
  }

  const vatSummary = groupVatSummary(payload);

  const lineItemsNodes = payload.lineItems
    .map((line) =>
      [
        "<DettaglioLinee>",
        `<NumeroLinea>${line.lineNumber}</NumeroLinea>`,
        `<Descrizione>${escapeXml(line.description)}</Descrizione>`,
        `<Quantita>${formatDecimal(line.quantity)}</Quantita>`,
        `<PrezzoUnitario>${formatDecimal(line.unitPrice)}</PrezzoUnitario>`,
        `<PrezzoTotale>${formatDecimal(line.totalPrice)}</PrezzoTotale>`,
        `<AliquotaIVA>${formatDecimal(line.vatRate)}</AliquotaIVA>`,
        line.nature ? `<Natura>${line.nature}</Natura>` : "",
        "</DettaglioLinee>",
      ].join("")
    )
    .join("");

  const vatSummaryNodes = vatSummary
    .map((row) =>
      [
        "<DatiRiepilogo>",
        `<AliquotaIVA>${formatDecimal(row.vatRate)}</AliquotaIVA>`,
        row.nature ? `<Natura>${row.nature}</Natura>` : "",
        `<ImponibileImporto>${formatDecimal(row.taxableAmount)}</ImponibileImporto>`,
        `<Imposta>${formatDecimal(row.taxAmount)}</Imposta>`,
        "</DatiRiepilogo>",
      ].join("")
    )
    .join("");

  const recipientPecNode = payload.transmissionData.recipientPec
    ? `<PECDestinatario>${escapeXml(payload.transmissionData.recipientPec)}</PECDestinatario>`
    : "";
  const subjectNode = payload.generalData.subject
    ? `<Causale>${escapeXml(payload.generalData.subject)}</Causale>`
    : "";

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<p:FatturaElettronica versione="${payload.transmissionData.transmissionFormat}" xmlns:ds="${FATTURA_PA_DIGITAL_SIGNATURE_NAMESPACE}" xmlns:p="${FATTURA_PA_NAMESPACE}">`,
    "<FatturaElettronicaHeader>",
    "<DatiTrasmissione>",
    "<IdTrasmittente>",
    `<IdPaese>${escapeXml(payload.transmissionData.transmissionCountryCode)}</IdPaese>`,
    `<IdCodice>${escapeXml(payload.transmissionData.transmissionVatCode)}</IdCodice>`,
    "</IdTrasmittente>",
    `<ProgressivoInvio>${escapeXml(payload.transmissionData.progressiveSend)}</ProgressivoInvio>`,
    `<FormatoTrasmissione>${payload.transmissionData.transmissionFormat}</FormatoTrasmissione>`,
    `<CodiceDestinatario>${escapeXml(payload.transmissionData.recipientCode)}</CodiceDestinatario>`,
    recipientPecNode,
    "</DatiTrasmissione>",
    renderParty("CedentePrestatore", payload.supplier),
    renderParty("CessionarioCommittente", payload.customer),
    "</FatturaElettronicaHeader>",
    "<FatturaElettronicaBody>",
    "<DatiGenerali>",
    "<DatiGeneraliDocumento>",
    `<TipoDocumento>${payload.generalData.documentType}</TipoDocumento>`,
    `<Divisa>${payload.generalData.currency}</Divisa>`,
    `<Data>${payload.generalData.date}</Data>`,
    `<Numero>${escapeXml(payload.generalData.number)}</Numero>`,
    subjectNode,
    `<ImportoTotaleDocumento>${formatDecimal(payload.generalData.totalAmount)}</ImportoTotaleDocumento>`,
    "</DatiGeneraliDocumento>",
    "</DatiGenerali>",
    "<DatiBeniServizi>",
    lineItemsNodes,
    vatSummaryNodes,
    "</DatiBeniServizi>",
    "</FatturaElettronicaBody>",
    "</p:FatturaElettronica>",
  ]
    .filter(Boolean)
    .join("");
};
