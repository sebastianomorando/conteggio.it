import {
  CODICE_DESTINATARIO_LENGTH,
  PROGRESSIVO_INVIO_MAX_LENGTH,
} from "./constants";
import { NATURA_OPTIONS } from "./definitions";
import type { FatturaElettronicaPayload } from "./types";

export interface ValidationError {
  field: string;
  message: string;
}

const CURRENCY_CODE_REGEX = /^[A-Z]{3}$/;
const DATE_ISO_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const NATURA_CODES = new Set(NATURA_OPTIONS.map((option) => option.code));

export const validateFatturaElettronica = (
  payload: FatturaElettronicaPayload
): ValidationError[] => {
  const errors: ValidationError[] = [];

  if (payload.transmissionData.progressiveSend.length > PROGRESSIVO_INVIO_MAX_LENGTH) {
    errors.push({
      field: "transmissionData.progressiveSend",
      message: `ProgressivoInvio deve avere massimo ${PROGRESSIVO_INVIO_MAX_LENGTH} caratteri`,
    });
  }

  if (payload.transmissionData.recipientCode.length !== CODICE_DESTINATARIO_LENGTH) {
    errors.push({
      field: "transmissionData.recipientCode",
      message: `CodiceDestinatario deve avere ${CODICE_DESTINATARIO_LENGTH} caratteri`,
    });
  }

  if (!CURRENCY_CODE_REGEX.test(payload.generalData.currency)) {
    errors.push({
      field: "generalData.currency",
      message: "Divisa deve essere un codice ISO 4217 di 3 lettere maiuscole (es: EUR)",
    });
  }

  if (!DATE_ISO_REGEX.test(payload.generalData.date)) {
    errors.push({
      field: "generalData.date",
      message: "Data deve essere in formato YYYY-MM-DD",
    });
  }

  if (!payload.supplier.fiscalRegime) {
    errors.push({
      field: "supplier.fiscalRegime",
      message: "RegimeFiscale e obbligatorio per il cedente/prestatore",
    });
  }

  if (payload.lineItems.length === 0) {
    errors.push({
      field: "lineItems",
      message: "Inserire almeno una linea in DatiBeniServizi",
    });
  }

  payload.lineItems.forEach((line, index) => {
    if (line.lineNumber <= 0) {
      errors.push({
        field: `lineItems[${index}].lineNumber`,
        message: "NumeroLinea deve essere maggiore di 0",
      });
    }

    if (line.quantity <= 0) {
      errors.push({
        field: `lineItems[${index}].quantity`,
        message: "Quantita deve essere maggiore di 0",
      });
    }

    if (line.totalPrice <= 0) {
      errors.push({
        field: `lineItems[${index}].totalPrice`,
        message: "PrezzoTotale deve essere maggiore di 0",
      });
    }

    if (line.vatRate < 0) {
      errors.push({
        field: `lineItems[${index}].vatRate`,
        message: "AliquotaIVA non puo essere negativa",
      });
    }

    if (line.nature && !NATURA_CODES.has(line.nature)) {
      errors.push({
        field: `lineItems[${index}].nature`,
        message: "Natura non valida secondo codifiche FatturaPA",
      });
    }

    if (line.vatRate === 0 && !line.nature) {
      errors.push({
        field: `lineItems[${index}].nature`,
        message: "Natura e obbligatoria quando AliquotaIVA e 0",
      });
    }

    if (line.vatRate > 0 && line.nature) {
      errors.push({
        field: `lineItems[${index}].nature`,
        message: "Natura va valorizzata solo con AliquotaIVA pari a 0",
      });
    }
  });

  if (payload.generalData.totalAmount <= 0) {
    errors.push({
      field: "generalData.totalAmount",
      message: "ImportoTotaleDocumento deve essere maggiore di 0",
    });
  }

  return errors;
};
