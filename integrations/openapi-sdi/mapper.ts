import type { FatturaElettronicaPayload } from "../../domain/fatturapa/types";
import type { OpenApiSdiCreateInvoiceInput } from "./types";

export const mapFatturaPayloadToOpenApiSdi = (
  payload: FatturaElettronicaPayload
): OpenApiSdiCreateInvoiceInput => ({
  countryCode: payload.supplier.vatCountryCode,
  vatCode: payload.supplier.vatCode,
  companyName: payload.supplier.companyName,
  taxCode: payload.supplier.taxCode,
  taxRegime: payload.supplier.fiscalRegime,
  addressStreet: payload.supplier.address.street,
  addressPostalCode: payload.supplier.address.zipCode,
  addressCity: payload.supplier.address.city,
  addressProvince: payload.supplier.address.province,
  recipientCode: payload.transmissionData.recipientCode,
  recipientPec: payload.transmissionData.recipientPec,
  customerCountryCode: payload.customer.vatCountryCode,
  customerVatCode: payload.customer.vatCode,
  customerCompanyName: payload.customer.companyName,
  customerAddressStreet: payload.customer.address.street,
  customerAddressPostalCode: payload.customer.address.zipCode,
  customerAddressCity: payload.customer.address.city,
  customerAddressProvince: payload.customer.address.province,
  invoiceDate: payload.generalData.date,
  invoiceNumber: payload.generalData.number,
  invoiceType: payload.generalData.documentType,
  invoiceCurrency: payload.generalData.currency,
  invoiceTotalAmount: payload.generalData.totalAmount,
  items: payload.lineItems.map((line) => ({
    description: line.description,
    quantity: line.quantity,
    unitPrice: line.unitPrice,
    vatRate: line.vatRate,
  })),
});
