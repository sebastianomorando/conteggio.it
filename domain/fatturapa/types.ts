export type FormatoTrasmissione = "FPR12" | "FPA12";

export type RegimeFiscale =
  | "RF01"
  | "RF02"
  | "RF04"
  | "RF05"
  | "RF06"
  | "RF07"
  | "RF08"
  | "RF09"
  | "RF10"
  | "RF11"
  | "RF12"
  | "RF13"
  | "RF14"
  | "RF15"
  | "RF16"
  | "RF17"
  | "RF18"
  | "RF19";

export type NaturaOperazione =
  | "N1"
  | "N2.1"
  | "N2.2"
  | "N3.1"
  | "N3.2"
  | "N3.3"
  | "N3.4"
  | "N3.5"
  | "N3.6"
  | "N4"
  | "N5"
  | "N6.1"
  | "N6.2"
  | "N6.3"
  | "N6.4"
  | "N6.5"
  | "N6.6"
  | "N6.7"
  | "N6.8"
  | "N6.9"
  | "N7";

export type TipoDocumento =
  | "TD01"
  | "TD02"
  | "TD03"
  | "TD04"
  | "TD05"
  | "TD06"
  | "TD16"
  | "TD17"
  | "TD18"
  | "TD19"
  | "TD20"
  | "TD21"
  | "TD22"
  | "TD23"
  | "TD24"
  | "TD25"
  | "TD26"
  | "TD27"
  | "TD28"
  | "TD29";

export interface FatturaAddress {
  street: string;
  civicNumber?: string;
  zipCode: string;
  city: string;
  province?: string;
  countryCode: string;
}

export interface FatturaParty {
  vatCountryCode: string;
  vatCode: string;
  taxCode?: string;
  companyName: string;
  fiscalRegime?: RegimeFiscale;
  address: FatturaAddress;
}

export interface DatiTrasmissione {
  transmissionCountryCode: string;
  transmissionVatCode: string;
  progressiveSend: string;
  transmissionFormat: FormatoTrasmissione;
  recipientCode: string;
  recipientPec?: string;
}

export interface DatiGeneraliDocumento {
  documentType: TipoDocumento;
  currency: string;
  date: string;
  number: string;
  subject?: string;
  totalAmount: number;
}

export interface DatiBeniServiziLinea {
  lineNumber: number;
  description: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  vatRate: number;
  nature?: NaturaOperazione;
}

export interface DatiRiepilogoIva {
  vatRate: number;
  nature?: NaturaOperazione;
  taxableAmount: number;
  taxAmount: number;
}

export interface FatturaElettronicaPayload {
  transmissionData: DatiTrasmissione;
  supplier: FatturaParty;
  customer: FatturaParty;
  generalData: DatiGeneraliDocumento;
  lineItems: DatiBeniServiziLinea[];
  vatSummary?: DatiRiepilogoIva[];
}
