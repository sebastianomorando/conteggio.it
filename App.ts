import { buildFatturaElettronicaXml } from "./domain/fatturapa/xmlBuilder";
import type { FatturaElettronicaPayload } from "./domain/fatturapa/types";
import { validateFatturaElettronica } from "./domain/fatturapa/validators";
import { mapFatturaPayloadToOpenApiSdi } from "./integrations/openapi-sdi/mapper";
import type { OpenApiSdiCreateInvoiceInput } from "./integrations/openapi-sdi/types";
import { InvoiceDraftStore } from "./store/invoiceDraftStore";

export class ContabilitaApp {
  readonly drafts = new InvoiceDraftStore();

  validateInvoice(payload: FatturaElettronicaPayload): string[] {
    return validateFatturaElettronica(payload).map(
      (error) => `${error.field}: ${error.message}`
    );
  }

  buildInvoiceXml(payload: FatturaElettronicaPayload): string {
    return buildFatturaElettronicaXml(payload);
  }

  mapInvoiceToOpenApi(payload: FatturaElettronicaPayload): OpenApiSdiCreateInvoiceInput {
    return mapFatturaPayloadToOpenApiSdi(payload);
  }
}
