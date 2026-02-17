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
  totalAmount: number;
}

export interface DatiBeniServiziLinea {
  lineNumber: number;
  description: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  vatRate: number;
}

export interface DatiRiepilogoIva {
  vatRate: number;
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
