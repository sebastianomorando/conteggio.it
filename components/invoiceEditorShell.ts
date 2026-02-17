import type { FatturaElettronicaPayload } from "../domain/fatturapa/types";

export interface InvoiceEditorShellState {
  draftId: string;
  payload: FatturaElettronicaPayload;
  dirty: boolean;
}

export const createInvoiceEditorState = (
  draftId: string,
  payload: FatturaElettronicaPayload
): InvoiceEditorShellState => ({
  draftId,
  payload,
  dirty: false,
});
