import { useEffect, useMemo, useState } from "preact/hooks";
import {
  createInvoiceDraftAction,
  createSamplePayload,
  drafts,
  fetchCounterparties,
  fetchDrafts,
  pushLog,
  statusOptions,
  updateInvoiceDraftAction,
} from "../state/appState";
import type { CounterpartyRecord, InvoiceDraftStatus } from "../types";
import { IVA_RATE_OPTIONS, NATURA_OPTIONS, REGIME_FISCALE_OPTIONS } from "../../domain/fatturapa/definitions";
import type { NaturaOperazione, RegimeFiscale } from "../../domain/fatturapa/types";

interface Counterparty {
  companyName: string;
  vatCode: string;
  taxCode: string;
  street: string;
  city: string;
  zipCode: string;
  province: string;
  countryCode: string;
}

interface InvoiceLine {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  vatRate: number;
  nature: NaturaOperazione | "";
}

interface InvoiceEditorModel {
  number: string;
  subject: string;
  fiscalRegime: RegimeFiscale;
  date: string;
  currency: string;
  progressiveSend: string;
  recipientCode: string;
  supplier: Counterparty;
  customer: Counterparty;
  lines: InvoiceLine[];
  notes: string;
}

interface VatRow {
  vatRate: number;
  nature?: NaturaOperazione;
  taxableAmount: number;
  taxAmount: number;
}

interface InvoiceEditorPageProps {
  id?: string;
}

type PartyRole = "supplier" | "customer";
type LineTaxDefault = { vatRate: number; nature: NaturaOperazione | "" };

const round2 = (value: number): number => Math.round(value * 100) / 100;

const sanitizeNumber = (raw: string, fallback: number): number => {
  const normalized = raw.replace(",", ".").trim();
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) {
    return fallback;
  }

  return parsed;
};

const toText = (value: unknown, fallback: string): string => {
  if (typeof value !== "string") {
    return fallback;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : fallback;
};

const regimeCodeSet = new Set(REGIME_FISCALE_OPTIONS.map((option) => option.code));
const natureCodeSet = new Set(NATURA_OPTIONS.map((option) => option.code));

const toRegimeFiscale = (value: unknown, fallback: RegimeFiscale): RegimeFiscale => {
  if (typeof value !== "string") {
    return fallback;
  }

  return regimeCodeSet.has(value as RegimeFiscale) ? (value as RegimeFiscale) : fallback;
};

const toNature = (value: unknown): NaturaOperazione | "" => {
  if (typeof value !== "string") {
    return "";
  }

  return natureCodeSet.has(value as NaturaOperazione) ? (value as NaturaOperazione) : "";
};

const toRecord = (value: unknown): Record<string, unknown> | null => {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  return value as Record<string, unknown>;
};

const toCounterparty = (raw: unknown, fallback: Counterparty): Counterparty => {
  const party = toRecord(raw);
  const address = toRecord(party?.address);

  if (!party) {
    return fallback;
  }

  return {
    companyName: toText(party.companyName, fallback.companyName),
    vatCode: toText(party.vatCode, fallback.vatCode),
    taxCode: toText(party.taxCode, fallback.taxCode),
    street: toText(address?.street, fallback.street),
    city: toText(address?.city, fallback.city),
    zipCode: toText(address?.zipCode, fallback.zipCode),
    province: toText(address?.province, fallback.province),
    countryCode: toText(address?.countryCode, fallback.countryCode),
  };
};

const toLine = (
  raw: unknown,
  index: number,
  fallbackTax: LineTaxDefault
): InvoiceLine => {
  const row = toRecord(raw);
  const quantity = Number(row?.quantity);
  const unitPrice = Number(row?.unitPrice);
  const vatRate = Number(row?.vatRate);

  return {
    id: crypto.randomUUID(),
    description: toText(row?.description, ""),
    quantity: Number.isFinite(quantity) ? quantity : 1,
    unitPrice: Number.isFinite(unitPrice) ? unitPrice : 0,
    vatRate: Number.isFinite(vatRate) ? vatRate : fallbackTax.vatRate,
    nature: toNature(row?.nature) || (Number.isFinite(vatRate) && vatRate === 0 ? fallbackTax.nature : ""),
  };
};

const getDefaultLineTaxForRegime = (regime: RegimeFiscale): LineTaxDefault => {
  switch (regime) {
    case "RF19":
    case "RF02":
      return { vatRate: 0, nature: "N2.2" };
    case "RF14":
      return { vatRate: 0, nature: "N5" };
    default:
      return { vatRate: 22, nature: "" };
  }
};

const isLineUsingTaxDefault = (line: InvoiceLine, defaults: LineTaxDefault): boolean =>
  line.vatRate === defaults.vatRate && line.nature === defaults.nature;

const createInitialModel = (): InvoiceEditorModel => {
  const sample = createSamplePayload();
  const supplier = sample.supplier as Record<string, unknown>;
  const supplierAddress = supplier.address as Record<string, unknown>;
  const customer = sample.customer as Record<string, unknown>;
  const customerAddress = customer.address as Record<string, unknown>;
  const generalData = sample.generalData as Record<string, unknown>;
  const transmissionData = sample.transmissionData as Record<string, unknown>;
  const fiscalRegime = toRegimeFiscale(supplier.fiscalRegime, "RF01");
  const lineDefaults = getDefaultLineTaxForRegime(fiscalRegime);

  return {
    number: toText(generalData.number, "24/2026"),
    subject: toText(generalData.subject, "Consulenza contabile mensile"),
    fiscalRegime,
    date: toText(generalData.date, new Date().toISOString().slice(0, 10)),
    currency: toText(generalData.currency, "EUR"),
    progressiveSend: toText(transmissionData.progressiveSend, "000000001"),
    recipientCode: toText(transmissionData.recipientCode, "0000000"),
    supplier: {
      companyName: toText(supplier.companyName, "ACME SRL"),
      vatCode: toText(supplier.vatCode, "01234567890"),
      taxCode: toText(supplier.taxCode, "01234567890"),
      street: toText(supplierAddress.street, "Via Roma"),
      city: toText(supplierAddress.city, "Milano"),
      zipCode: toText(supplierAddress.zipCode, "20100"),
      province: toText(supplierAddress.province, "MI"),
      countryCode: toText(supplierAddress.countryCode, "IT"),
    },
    customer: {
      companyName: toText(customer.companyName, "Cliente SPA"),
      vatCode: toText(customer.vatCode, "09876543210"),
      taxCode: toText(customer.taxCode, "09876543210"),
      street: toText(customerAddress.street, "Via Verdi"),
      city: toText(customerAddress.city, "Roma"),
      zipCode: toText(customerAddress.zipCode, "00100"),
      province: toText(customerAddress.province, "RM"),
      countryCode: toText(customerAddress.countryCode, "IT"),
    },
    lines: [
      {
        id: crypto.randomUUID(),
        description: "Consulenza contabile mensile",
        quantity: 1,
        unitPrice: 100,
        vatRate: lineDefaults.vatRate,
        nature: lineDefaults.nature,
      },
    ],
    notes: "Pagamento a 30 giorni. Grazie per la collaborazione.",
  };
};

const createModelFromPayload = (payload: unknown): InvoiceEditorModel | null => {
  const root = toRecord(payload);
  if (!root) {
    return null;
  }

  const base = createInitialModel();
  const transmissionData = toRecord(root.transmissionData);
  const generalData = toRecord(root.generalData);
  const supplier = toRecord(root.supplier);
  const customer = toRecord(root.customer);
  const lineItems = Array.isArray(root.lineItems) ? root.lineItems : [];

  const fiscalRegime = toRegimeFiscale(supplier?.fiscalRegime, base.fiscalRegime);
  const defaultTax = getDefaultLineTaxForRegime(fiscalRegime);
  const lines = lineItems.length > 0
    ? lineItems.map((line, index) => toLine(line, index, defaultTax))
    : base.lines;

  return {
    ...base,
    number: toText(generalData?.number, base.number),
    subject: toText(generalData?.subject, base.subject),
    fiscalRegime,
    date: toText(generalData?.date, base.date),
    currency: toText(generalData?.currency, base.currency),
    progressiveSend: toText(transmissionData?.progressiveSend, base.progressiveSend),
    recipientCode: toText(transmissionData?.recipientCode, base.recipientCode),
    supplier: toCounterparty(supplier, base.supplier),
    customer: toCounterparty(customer, base.customer),
    lines,
  };
};

const formatSuggestionMeta = (entry: CounterpartyRecord): string => {
  const details: string[] = [];

  if (entry.vat_code) {
    details.push(`P.IVA ${entry.vat_code}`);
  }

  if (entry.city) {
    details.push(entry.city);
  }

  details.push(entry.source === "company" ? "azienda" : "anagrafica");
  return details.join(" - ");
};

const InvoiceEditorPage = ({ id }: InvoiceEditorPageProps) => {
  const routeDraftId = id ? decodeURIComponent(id) : null;
  const [model, setModel] = useState<InvoiceEditorModel>(createInitialModel());
  const [draftStatus, setDraftStatus] = useState<InvoiceDraftStatus>("draft");
  const [activeDraftId, setActiveDraftId] = useState<string | null>(null);
  const [hasRequestedDraftFetch, setHasRequestedDraftFetch] = useState(false);
  const [loadedDraftForRoute, setLoadedDraftForRoute] = useState<string | null>(null);

  const [supplierSuggestions, setSupplierSuggestions] = useState<CounterpartyRecord[]>([]);
  const [customerSuggestions, setCustomerSuggestions] = useState<CounterpartyRecord[]>([]);
  const availableDrafts = drafts.value;

  const linesWithTotals = useMemo(
    () =>
      model.lines.map((line, index) => {
        const total = round2(line.quantity * line.unitPrice);
        const tax = round2((total * line.vatRate) / 100);

        return {
          ...line,
          rowNumber: index + 1,
          total,
          tax,
        };
      }),
    [model.lines]
  );

  const vatSummary = useMemo(() => {
    const grouped = new Map<string, VatRow>();

    linesWithTotals.forEach((line) => {
      const key = `${line.vatRate}|${line.nature || ""}`;
      const row = grouped.get(key);
      if (!row) {
        grouped.set(key, {
          vatRate: line.vatRate,
          nature: line.nature || undefined,
          taxableAmount: line.total,
          taxAmount: line.tax,
        });
        return;
      }

      row.taxableAmount = round2(row.taxableAmount + line.total);
      row.taxAmount = round2(row.taxAmount + line.tax);
    });

    return Array.from(grouped.values()).sort((left, right) => {
      if (left.vatRate !== right.vatRate) {
        return left.vatRate - right.vatRate;
      }

      return (left.nature || "").localeCompare(right.nature || "");
    });
  }, [linesWithTotals]);

  const taxableTotal = useMemo(
    () => round2(linesWithTotals.reduce((acc, row) => acc + row.total, 0)),
    [linesWithTotals]
  );

  const taxTotal = useMemo(
    () => round2(vatSummary.reduce((acc, row) => acc + row.taxAmount, 0)),
    [vatSummary]
  );

  const grandTotal = useMemo(() => round2(taxableTotal + taxTotal), [taxableTotal, taxTotal]);

  const updateModel = (next: Partial<InvoiceEditorModel>) => {
    setModel((current) => ({ ...current, ...next }));
  };

  const updateSupplier = (key: keyof Counterparty, value: string) => {
    setModel((current) => ({
      ...current,
      supplier: {
        ...current.supplier,
        [key]: value,
      },
    }));
  };

  const updateCustomer = (key: keyof Counterparty, value: string) => {
    setModel((current) => ({
      ...current,
      customer: {
        ...current.customer,
        [key]: value,
      },
    }));
  };

  const updateLine = (lineId: string, patch: Partial<InvoiceLine>) => {
    setModel((current) => ({
      ...current,
      lines: current.lines.map((line) =>
        line.id === lineId
          ? {
              ...line,
              ...patch,
            }
          : line
      ),
    }));
  };

  const updateLineVatRate = (lineId: string, vatRate: number) => {
    setModel((current) => ({
      ...current,
      lines: current.lines.map((line) => {
        if (line.id !== lineId) {
          return line;
        }

        const defaults = getDefaultLineTaxForRegime(current.fiscalRegime);
        return {
          ...line,
          vatRate,
          nature: vatRate > 0 ? "" : line.nature || defaults.nature,
        };
      }),
    }));
  };

  const updateLineNature = (lineId: string, nature: NaturaOperazione | "") => {
    setModel((current) => ({
      ...current,
      lines: current.lines.map((line) => {
        if (line.id !== lineId) {
          return line;
        }

        const defaults = getDefaultLineTaxForRegime(current.fiscalRegime);
        return {
          ...line,
          nature,
          vatRate: nature ? 0 : line.vatRate === 0 ? defaults.vatRate : line.vatRate,
        };
      }),
    }));
  };

  const updateFiscalRegime = (nextRegime: RegimeFiscale) => {
    setModel((current) => {
      const previousDefaults = getDefaultLineTaxForRegime(current.fiscalRegime);
      const nextDefaults = getDefaultLineTaxForRegime(nextRegime);

      return {
        ...current,
        fiscalRegime: nextRegime,
        lines: current.lines.map((line) =>
          isLineUsingTaxDefault(line, previousDefaults)
            ? {
                ...line,
                vatRate: nextDefaults.vatRate,
                nature: nextDefaults.nature,
              }
            : line
        ),
      };
    });
  };

  const addLine = () => {
    setModel((current) => ({
      ...current,
      lines: [
        ...current.lines,
        {
          ...getDefaultLineTaxForRegime(current.fiscalRegime),
          id: crypto.randomUUID(),
          description: "",
          quantity: 1,
          unitPrice: 0,
        },
      ],
    }));
  };

  const removeLine = (lineId: string) => {
    setModel((current) => ({
      ...current,
      lines:
        current.lines.length > 1
          ? current.lines.filter((line) => line.id !== lineId)
          : current.lines,
    }));
  };

  const applySuggestion = (role: PartyRole, entry: CounterpartyRecord) => {
    const patch: Counterparty = {
      companyName: entry.name,
      vatCode: entry.vat_code || "",
      taxCode: entry.tax_code || "",
      street: entry.street || "",
      city: entry.city || "",
      zipCode: entry.zip_code || "",
      province: entry.province || "",
      countryCode: entry.country_code || "IT",
    };

    if (role === "supplier") {
      setModel((current) => ({ ...current, supplier: patch }));
      setSupplierSuggestions([]);
      return;
    }

    setModel((current) => ({ ...current, customer: patch }));
    setCustomerSuggestions([]);
  };

  useEffect(() => {
    void fetchCounterparties({ limit: 80, silent: true });
  }, []);

  useEffect(() => {
    const query = model.supplier.companyName.trim();
    if (query.length < 2) {
      setSupplierSuggestions([]);
      return;
    }

    const timer = setTimeout(() => {
      void fetchCounterparties({
        q: query,
        role: "supplier",
        limit: 8,
        silent: true,
        writeToStore: false,
      }).then(setSupplierSuggestions);
    }, 180);

    return () => clearTimeout(timer);
  }, [model.supplier.companyName]);

  useEffect(() => {
    const query = model.customer.companyName.trim();
    if (query.length < 2) {
      setCustomerSuggestions([]);
      return;
    }

    const timer = setTimeout(() => {
      void fetchCounterparties({
        q: query,
        role: "customer",
        limit: 8,
        silent: true,
        writeToStore: false,
      }).then(setCustomerSuggestions);
    }, 180);

    return () => clearTimeout(timer);
  }, [model.customer.companyName]);

  useEffect(() => {
    setHasRequestedDraftFetch(false);
    setLoadedDraftForRoute(null);
    if (!routeDraftId) {
      setActiveDraftId(null);
    }
  }, [routeDraftId]);

  useEffect(() => {
    if (!routeDraftId || loadedDraftForRoute === routeDraftId) {
      return;
    }

    const draft = availableDrafts.find((entry) => entry.id === routeDraftId);
    if (draft) {
      const mapped = createModelFromPayload(draft.payload);
      if (mapped) {
        setModel(mapped);
        setDraftStatus(draft.status);
        setActiveDraftId(draft.id);
        setLoadedDraftForRoute(routeDraftId);
      } else {
        pushLog(`Bozza ${routeDraftId} non caricabile: payload non valido`);
      }
      return;
    }

    if (hasRequestedDraftFetch) {
      return;
    }

    setHasRequestedDraftFetch(true);
    void fetchDrafts(true);
  }, [availableDrafts, routeDraftId, loadedDraftForRoute, hasRequestedDraftFetch]);

  const buildPayload = () => ({
    transmissionData: {
      transmissionCountryCode: "IT",
      transmissionVatCode: model.supplier.vatCode,
      progressiveSend: model.progressiveSend,
      transmissionFormat: "FPR12",
      recipientCode: model.recipientCode,
    },
    supplier: {
      vatCountryCode: model.supplier.countryCode,
      vatCode: model.supplier.vatCode,
      taxCode: model.supplier.taxCode,
      companyName: model.supplier.companyName,
      fiscalRegime: model.fiscalRegime,
      address: {
        street: model.supplier.street,
        zipCode: model.supplier.zipCode,
        city: model.supplier.city,
        province: model.supplier.province,
        countryCode: model.supplier.countryCode,
      },
    },
    customer: {
      vatCountryCode: model.customer.countryCode,
      vatCode: model.customer.vatCode,
      taxCode: model.customer.taxCode,
      companyName: model.customer.companyName,
      address: {
        street: model.customer.street,
        zipCode: model.customer.zipCode,
        city: model.customer.city,
        province: model.customer.province,
        countryCode: model.customer.countryCode,
      },
    },
    generalData: {
      documentType: "TD01",
      currency: model.currency,
      date: model.date,
      number: model.number,
      subject: model.subject,
      totalAmount: grandTotal,
    },
    lineItems: linesWithTotals.map((line) => ({
      lineNumber: line.rowNumber,
      description: line.description,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      totalPrice: line.total,
      vatRate: line.vatRate,
      ...(line.nature ? { nature: line.nature } : {}),
    })),
    vatSummary,
  });

  const saveDraft = async () => {
    const targetDraftId = activeDraftId || routeDraftId;
    const ok = targetDraftId
      ? await updateInvoiceDraftAction(targetDraftId, buildPayload(), draftStatus)
      : await createInvoiceDraftAction(buildPayload(), draftStatus);

    if (ok) {
      pushLog(
        targetDraftId
          ? `Fattura ${model.number} aggiornata`
          : `Nuova bozza fattura ${model.number} salvata`
      );
    }
  };

  const printPdfA4 = () => {
    window.print();
    pushLog("Aperta finestra stampa/PDF in formato A4");
  };

  const isEditingExistingDraft = Boolean(activeDraftId || routeDraftId);

  return (
    <section class="panel invoice-editor-panel">
      <header class="invoice-editor-header print-hidden">
        <div>
          <h2>{isEditingExistingDraft ? "Modifica Fattura" : "Nuova Fattura"}</h2>
          <p class="muted">
            Compila i dati essenziali e salva senza passaggi tecnici.
          </p>
        </div>
        <div class="actions">
          <label class="inline-label">
            Stato bozza
            <select
              value={draftStatus}
              onChange={(event) =>
                setDraftStatus((event.currentTarget as HTMLSelectElement).value as InvoiceDraftStatus)
              }
            >
              {statusOptions.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </label>
          <button type="button" class="ghost" onClick={printPdfA4}>
            Stampa / PDF A4
          </button>
          <button type="button" onClick={() => void saveDraft()}>
            {isEditingExistingDraft ? "Salva modifiche" : "Salva fattura"}
          </button>
        </div>
      </header>

      <div class="invoice-editor-grid">
        <section class="editor-top-row print-hidden">
          <section class="editor-card">
            <h3>Testata documento</h3>
            <label>
              Numero fattura
              <input
                type="text"
                value={model.number}
                onInput={(event) => updateModel({ number: (event.currentTarget as HTMLInputElement).value })}
              />
            </label>
            <label>
              Soggetto
              <input
                type="text"
                value={model.subject}
                onInput={(event) =>
                  updateModel({ subject: (event.currentTarget as HTMLInputElement).value })
                }
              />
            </label>
            <label>
              Regime fiscale valido per la fattura che si sta generando
              <select
                value={model.fiscalRegime}
                onChange={(event) =>
                  updateFiscalRegime((event.currentTarget as HTMLSelectElement).value as RegimeFiscale)
                }
              >
                {REGIME_FISCALE_OPTIONS.map((option) => (
                  <option key={option.code} value={option.code}>
                    {option.code} - {option.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Data
              <input
                type="date"
                value={model.date}
                onInput={(event) => updateModel({ date: (event.currentTarget as HTMLInputElement).value })}
              />
            </label>
            <label>
              Divisa
              <input
                type="text"
                value={model.currency}
                onInput={(event) =>
                  updateModel({ currency: (event.currentTarget as HTMLInputElement).value.toUpperCase() })
                }
              />
            </label>
            <label>
              Progressivo invio
              <input
                type="text"
                value={model.progressiveSend}
                onInput={(event) =>
                  updateModel({ progressiveSend: (event.currentTarget as HTMLInputElement).value })
                }
              />
            </label>
            <label>
              Codice destinatario
              <input
                type="text"
                value={model.recipientCode}
                onInput={(event) =>
                  updateModel({ recipientCode: (event.currentTarget as HTMLInputElement).value })
                }
              />
            </label>
          </section>
        </section>

        <article class="invoice-sheet">
          <header class="invoice-sheet-header">
            <h3>Fattura n. {model.number}</h3>
            <p class="muted">Soggetto: {model.subject || "-"}</p>
            <p class="muted">Data: {model.date}</p>
          </header>

          <div class="sheet-parties">
            <section>
              <h4>Fornitore</h4>
              <input
                class="sheet-input"
                value={model.supplier.companyName}
                onInput={(event) =>
                  updateSupplier("companyName", (event.currentTarget as HTMLInputElement).value)
                }
              />
              {supplierSuggestions.length > 0 ? (
                <div class="autocomplete-list print-hidden">
                  {supplierSuggestions.map((entry) => (
                    <button
                      key={entry.id}
                      type="button"
                      class="autocomplete-item"
                      onClick={() => applySuggestion("supplier", entry)}
                    >
                      <strong>{entry.name}</strong>
                      <span>{formatSuggestionMeta(entry)}</span>
                    </button>
                  ))}
                </div>
              ) : null}
              <input
                class="sheet-input"
                value={`P.IVA ${model.supplier.vatCode}`}
                onInput={(event) =>
                  updateSupplier(
                    "vatCode",
                    (event.currentTarget as HTMLInputElement).value.replace(/^P\.IVA\s*/, "")
                  )
                }
              />
              <input
                class="sheet-input"
                value={model.supplier.street}
                onInput={(event) =>
                  updateSupplier("street", (event.currentTarget as HTMLInputElement).value)
                }
              />
              <input
                class="sheet-input"
                value={model.supplier.city}
                onInput={(event) =>
                  updateSupplier("city", (event.currentTarget as HTMLInputElement).value)
                }
              />
            </section>

            <section>
              <h4>Cliente</h4>
              <input
                class="sheet-input"
                value={model.customer.companyName}
                onInput={(event) =>
                  updateCustomer("companyName", (event.currentTarget as HTMLInputElement).value)
                }
              />
              {customerSuggestions.length > 0 ? (
                <div class="autocomplete-list print-hidden">
                  {customerSuggestions.map((entry) => (
                    <button
                      key={entry.id}
                      type="button"
                      class="autocomplete-item"
                      onClick={() => applySuggestion("customer", entry)}
                    >
                      <strong>{entry.name}</strong>
                      <span>{formatSuggestionMeta(entry)}</span>
                    </button>
                  ))}
                </div>
              ) : null}
              <input
                class="sheet-input"
                value={`P.IVA ${model.customer.vatCode}`}
                onInput={(event) =>
                  updateCustomer(
                    "vatCode",
                    (event.currentTarget as HTMLInputElement).value.replace(/^P\.IVA\s*/, "")
                  )
                }
              />
              <input
                class="sheet-input"
                value={model.customer.street}
                onInput={(event) =>
                  updateCustomer("street", (event.currentTarget as HTMLInputElement).value)
                }
              />
              <input
                class="sheet-input"
                value={model.customer.city}
                onInput={(event) =>
                  updateCustomer("city", (event.currentTarget as HTMLInputElement).value)
                }
              />
            </section>
          </div>

          <div class="sheet-lines-toolbar print-hidden">
            <h4>Righe documento</h4>
            <button type="button" class="sheet-add-line-button" onClick={addLine} aria-label="Aggiungi riga">
              +
            </button>
          </div>

          <table class="sheet-lines">
            <thead>
              <tr>
                <th>#</th>
                <th>Descrizione</th>
                <th>Qta</th>
                <th>Prezzo</th>
                <th>Natura</th>
                <th>IVA</th>
                <th>Totale</th>
                <th class="print-hidden">Azioni</th>
              </tr>
            </thead>
            <tbody>
              {linesWithTotals.map((line) => (
                <tr key={line.id}>
                  <td>{line.rowNumber}</td>
                  <td>
                    <input
                      class="sheet-input"
                      value={line.description}
                      onInput={(event) =>
                        updateLine(line.id, {
                          description: (event.currentTarget as HTMLInputElement).value,
                        })
                      }
                    />
                  </td>
                  <td>
                    <input
                      class="sheet-input numeric"
                      value={String(line.quantity)}
                      onInput={(event) =>
                        updateLine(line.id, {
                          quantity: sanitizeNumber(
                            (event.currentTarget as HTMLInputElement).value,
                            line.quantity
                          ),
                        })
                      }
                    />
                  </td>
                  <td>
                    <input
                      class="sheet-input numeric"
                      value={line.unitPrice.toFixed(2)}
                      onInput={(event) =>
                        updateLine(line.id, {
                          unitPrice: sanitizeNumber(
                            (event.currentTarget as HTMLInputElement).value,
                            line.unitPrice
                          ),
                        })
                      }
                    />
                  </td>
                  <td>
                    <select
                      class="sheet-input"
                      value={line.nature}
                      onChange={(event) =>
                        updateLineNature(
                          line.id,
                          (event.currentTarget as HTMLSelectElement).value as NaturaOperazione | ""
                        )
                      }
                    >
                      <option value="">Imponibile (nessuna natura)</option>
                      {NATURA_OPTIONS.map((option) => (
                        <option key={option.code} value={option.code}>
                          {option.code} - {option.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <select
                      class="sheet-input numeric"
                      value={line.vatRate.toFixed(2)}
                      onChange={(event) =>
                        updateLineVatRate(line.id, Number((event.currentTarget as HTMLSelectElement).value))
                      }
                    >
                      {IVA_RATE_OPTIONS.map((rate) => (
                        <option key={rate} value={rate.toFixed(2)}>
                          {rate.toFixed(2)}%
                        </option>
                      ))}
                    </select>
                  </td>
                  <td class="numeric">{line.total.toFixed(2)}</td>
                  <td class="print-hidden line-actions-cell">
                    <button
                      type="button"
                      class="sheet-remove-line-button"
                      onClick={() => removeLine(line.id)}
                      aria-label={`Elimina riga ${line.rowNumber}`}
                    >
                      🗑
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <section class="sheet-summary">
            <h4>Riepilogo IVA</h4>
            <table>
              <thead>
                <tr>
                  <th>Aliquota</th>
                  <th>Natura</th>
                  <th>Imponibile</th>
                  <th>Imposta</th>
                </tr>
              </thead>
              <tbody>
                {vatSummary.map((row) => (
                  <tr key={`${row.vatRate}-${row.nature || "none"}`}>
                    <td>{row.vatRate.toFixed(2)}%</td>
                    <td>{row.nature || "-"}</td>
                    <td class="numeric">{row.taxableAmount.toFixed(2)}</td>
                    <td class="numeric">{row.taxAmount.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div class="sheet-totals">
              <div>
                <span>Totale imponibile</span>
                <strong>
                  {taxableTotal.toFixed(2)} {model.currency}
                </strong>
              </div>
              <div>
                <span>Totale imposta</span>
                <strong>
                  {taxTotal.toFixed(2)} {model.currency}
                </strong>
              </div>
              <div class="grand-total">
                <span>Totale documento</span>
                <strong>
                  {grandTotal.toFixed(2)} {model.currency}
                </strong>
              </div>
            </div>
          </section>

          <footer class="sheet-footer">
            <h4>Note</h4>
            <textarea
              value={model.notes}
              onInput={(event) =>
                updateModel({ notes: (event.currentTarget as HTMLTextAreaElement).value })
              }
            />
          </footer>
        </article>
      </div>
    </section>
  );
};

export default InvoiceEditorPage;
