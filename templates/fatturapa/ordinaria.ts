import type { FatturaElettronicaPayload } from "../../domain/fatturapa/types";

export const createFatturaOrdinariaTemplate = (): FatturaElettronicaPayload => ({
  transmissionData: {
    transmissionCountryCode: "IT",
    transmissionVatCode: "01234567890",
    progressiveSend: "000000001",
    transmissionFormat: "FPR12",
    recipientCode: "0000000",
  },
  supplier: {
    vatCountryCode: "IT",
    vatCode: "01234567890",
    taxCode: "01234567890",
    companyName: "ACME SRL",
    fiscalRegime: "RF01",
    address: {
      street: "Via Roma",
      civicNumber: "10",
      zipCode: "20100",
      city: "Milano",
      province: "MI",
      countryCode: "IT",
    },
  },
  customer: {
    vatCountryCode: "IT",
    vatCode: "09876543210",
    taxCode: "09876543210",
    companyName: "Cliente SPA",
    address: {
      street: "Via Verdi",
      civicNumber: "5",
      zipCode: "00100",
      city: "Roma",
      province: "RM",
      countryCode: "IT",
    },
  },
  generalData: {
    documentType: "TD01",
    currency: "EUR",
    date: "2026-02-17",
    number: "24/2026",
    totalAmount: 122.0,
  },
  lineItems: [
    {
      lineNumber: 1,
      description: "Consulenza contabile mensile",
      quantity: 1,
      unitPrice: 100,
      totalPrice: 100,
      vatRate: 22,
    },
  ],
});
