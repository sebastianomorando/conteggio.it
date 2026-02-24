import type {
  DatiBeniServiziLinea,
  DatiRiepilogoIva,
  FatturaAddress,
  FatturaElettronicaPayload,
  FatturaParty,
  FormatoTrasmissione,
  NaturaOperazione,
  RegimeFiscale,
  TipoDocumento,
} from "./types";

const round2 = (value: number): number => Math.round(value * 100) / 100;

const nsTag = (tag: string): string => `(?:[A-Za-z0-9_\\-]+:)?${tag}`;

const decodeXml = (value: string): string =>
  value
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&apos;", "'")
    .replaceAll("&amp;", "&");

const extractFirstBlock = (xml: string, tag: string): string | null => {
  const regex = new RegExp(`<${nsTag(tag)}\\b[^>]*>([\\s\\S]*?)<\\/${nsTag(tag)}>`, "i");
  const match = xml.match(regex);
  return match?.[1] || null;
};

const extractAllBlocks = (xml: string, tag: string): string[] => {
  const regex = new RegExp(`<${nsTag(tag)}\\b[^>]*>([\\s\\S]*?)<\\/${nsTag(tag)}>`, "gi");
  const matches: string[] = [];
  let current: RegExpExecArray | null;

  while ((current = regex.exec(xml)) !== null) {
    matches.push(current[1] || "");
  }

  return matches;
};

const extractText = (xml: string, tag: string): string | null => {
  const block = extractFirstBlock(xml, tag);
  if (block === null) {
    return null;
  }

  const clean = decodeXml(block.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").trim());
  return clean.length > 0 ? clean : null;
};

const requireBlock = (xml: string, tag: string, field: string): string => {
  const block = extractFirstBlock(xml, tag);
  if (block === null) {
    throw new Error(`Tag XML mancante: ${field}`);
  }
  return block;
};

const requireText = (xml: string, tag: string, field: string): string => {
  const value = extractText(xml, tag);
  if (!value) {
    throw new Error(`Valore XML mancante: ${field}`);
  }
  return value;
};

const parseNumber = (value: string | null, field: string, fallback?: number): number => {
  if (!value || value.trim().length === 0) {
    if (fallback !== undefined) {
      return fallback;
    }
    throw new Error(`Numero XML mancante: ${field}`);
  }

  const normalized = value.replace(",", ".").trim();
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) {
    throw new Error(`Numero XML non valido (${field}): ${value}`);
  }

  return parsed;
};

const parseInteger = (value: string | null, field: string, fallback?: number): number =>
  Math.trunc(parseNumber(value, field, fallback));

const parseAddress = (xml: string, prefix: string): FatturaAddress => ({
  street: requireText(xml, "Indirizzo", `${prefix}.Indirizzo`),
  civicNumber: extractText(xml, "NumeroCivico") || undefined,
  zipCode: requireText(xml, "CAP", `${prefix}.CAP`),
  city: requireText(xml, "Comune", `${prefix}.Comune`),
  province: extractText(xml, "Provincia") || undefined,
  countryCode: requireText(xml, "Nazione", `${prefix}.Nazione`),
});

const parseAnagraficaName = (anagraficaXml: string, fieldPrefix: string): string => {
  const denomination = extractText(anagraficaXml, "Denominazione");
  if (denomination) {
    return denomination;
  }

  const firstName = extractText(anagraficaXml, "Nome");
  const lastName = extractText(anagraficaXml, "Cognome");
  const personalName = [firstName, lastName].filter(Boolean).join(" ").trim();

  if (personalName.length > 0) {
    return personalName;
  }

  throw new Error(`Valore XML mancante: ${fieldPrefix}.Denominazione/Nome/Cognome`);
};

const parseParty = (
  xml: string,
  options: { isSupplier: boolean; prefix: string }
): FatturaParty => {
  const dataNode = requireBlock(xml, "DatiAnagrafici", `${options.prefix}.DatiAnagrafici`);
  const vatNode = requireBlock(dataNode, "IdFiscaleIVA", `${options.prefix}.IdFiscaleIVA`);
  const companyNode = requireBlock(dataNode, "Anagrafica", `${options.prefix}.Anagrafica`);
  const sedeNode = requireBlock(xml, "Sede", `${options.prefix}.Sede`);

  const fiscalRegime = extractText(dataNode, "RegimeFiscale");

  return {
    vatCountryCode: requireText(vatNode, "IdPaese", `${options.prefix}.IdPaese`),
    vatCode: requireText(vatNode, "IdCodice", `${options.prefix}.IdCodice`),
    taxCode: extractText(dataNode, "CodiceFiscale") || undefined,
    companyName: parseAnagraficaName(companyNode, options.prefix),
    fiscalRegime: options.isSupplier ? (fiscalRegime as RegimeFiscale | undefined) : undefined,
    address: parseAddress(sedeNode, `${options.prefix}.Sede`),
  };
};

const parseLineItems = (xml: string): DatiBeniServiziLinea[] => {
  const rows = extractAllBlocks(xml, "DettaglioLinee");
  if (rows.length === 0) {
    throw new Error("Nessun DettaglioLinee trovato nel file XML");
  }

  return rows.map((row, index) => {
    const quantity = parseNumber(extractText(row, "Quantita"), `lineItems[${index}].Quantita`, 1);
    const unitPrice = parseNumber(
      extractText(row, "PrezzoUnitario"),
      `lineItems[${index}].PrezzoUnitario`,
      0
    );
    const totalPrice = parseNumber(
      extractText(row, "PrezzoTotale"),
      `lineItems[${index}].PrezzoTotale`,
      round2(quantity * unitPrice)
    );

    return {
      lineNumber: parseInteger(
        extractText(row, "NumeroLinea"),
        `lineItems[${index}].NumeroLinea`,
        index + 1
      ),
      description: requireText(row, "Descrizione", `lineItems[${index}].Descrizione`),
      quantity,
      unitPrice,
      totalPrice,
      vatRate: parseNumber(extractText(row, "AliquotaIVA"), `lineItems[${index}].AliquotaIVA`),
      nature: (extractText(row, "Natura") as NaturaOperazione | null) || undefined,
    };
  });
};

const parseVatSummary = (xml: string): DatiRiepilogoIva[] | undefined => {
  const rows = extractAllBlocks(xml, "DatiRiepilogo");
  if (rows.length === 0) {
    return undefined;
  }

  return rows.map((row, index) => ({
    vatRate: parseNumber(extractText(row, "AliquotaIVA"), `vatSummary[${index}].AliquotaIVA`),
    nature: (extractText(row, "Natura") as NaturaOperazione | null) || undefined,
    taxableAmount: parseNumber(
      extractText(row, "ImponibileImporto"),
      `vatSummary[${index}].ImponibileImporto`
    ),
    taxAmount: parseNumber(extractText(row, "Imposta"), `vatSummary[${index}].Imposta`),
  }));
};

const readRootVersion = (xml: string): string | null => {
  const rootOpen = xml.match(new RegExp(`<${nsTag("FatturaElettronica")}\\b([^>]*)>`, "i"));
  if (!rootOpen?.[1]) {
    return null;
  }

  const attr = rootOpen[1].match(/\bversione\s*=\s*["']([^"']+)["']/i);
  return attr?.[1] || null;
};

export const parseFatturaElettronicaXml = (xml: string): FatturaElettronicaPayload => {
  if (
    !new RegExp(`<${nsTag("FatturaElettronica")}\\b`, "i").test(xml) ||
    !new RegExp(`<\\/${nsTag("FatturaElettronica")}>`, "i").test(xml)
  ) {
    throw new Error("XML non valido o malformato");
  }

  const transmissionNode = requireBlock(xml, "DatiTrasmissione", "DatiTrasmissione");
  const supplierNode = requireBlock(xml, "CedentePrestatore", "CedentePrestatore");
  const customerNode = requireBlock(xml, "CessionarioCommittente", "CessionarioCommittente");
  const generalDataNode = requireBlock(xml, "DatiGeneraliDocumento", "DatiGeneraliDocumento");

  const causali = extractAllBlocks(generalDataNode, "Causale")
    .map((entry) => decodeXml(entry.trim()))
    .filter((entry) => entry.length > 0);

  const transmissionFormat =
    (extractText(transmissionNode, "FormatoTrasmissione") ||
      readRootVersion(xml) ||
      "FPR12") as FormatoTrasmissione;

  return {
    transmissionData: {
      transmissionCountryCode: requireText(transmissionNode, "IdPaese", "DatiTrasmissione.IdPaese"),
      transmissionVatCode: requireText(transmissionNode, "IdCodice", "DatiTrasmissione.IdCodice"),
      progressiveSend: requireText(
        transmissionNode,
        "ProgressivoInvio",
        "DatiTrasmissione.ProgressivoInvio"
      ),
      transmissionFormat,
      recipientCode: requireText(
        transmissionNode,
        "CodiceDestinatario",
        "DatiTrasmissione.CodiceDestinatario"
      ),
      recipientPec: extractText(transmissionNode, "PECDestinatario") || undefined,
    },
    supplier: parseParty(supplierNode, { isSupplier: true, prefix: "CedentePrestatore" }),
    customer: parseParty(customerNode, { isSupplier: false, prefix: "CessionarioCommittente" }),
    generalData: {
      documentType: requireText(generalDataNode, "TipoDocumento", "DatiGeneraliDocumento.TipoDocumento") as TipoDocumento,
      currency: requireText(generalDataNode, "Divisa", "DatiGeneraliDocumento.Divisa"),
      date: requireText(generalDataNode, "Data", "DatiGeneraliDocumento.Data"),
      number: requireText(generalDataNode, "Numero", "DatiGeneraliDocumento.Numero"),
      subject: causali.length > 0 ? causali.join(" | ") : undefined,
      totalAmount: parseNumber(
        extractText(generalDataNode, "ImportoTotaleDocumento"),
        "DatiGeneraliDocumento.ImportoTotaleDocumento"
      ),
    },
    lineItems: parseLineItems(xml),
    vatSummary: parseVatSummary(xml),
  };
};
