import { useEffect, useMemo, useState } from "preact/hooks";
import {
  createInvoiceDraftAction,
  createSamplePayload,
  fetchCounterparties,
  pushLog,
  statusOptions,
} from "../state/appState";
import type { CounterpartyRecord, InvoiceDraftStatus } from "../types";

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
}

interface InvoiceEditorModel {
  number: string;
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
  taxableAmount: number;
  taxAmount: number;
}

type PartyRole = "supplier" | "customer";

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

const createInitialModel = (): InvoiceEditorModel => {
  const sample = createSamplePayload();
  const supplier = sample.supplier as Record<string, unknown>;
  const supplierAddress = supplier.address as Record<string, unknown>;
  const customer = sample.customer as Record<string, unknown>;
  const customerAddress = customer.address as Record<string, unknown>;
  const generalData = sample.generalData as Record<string, unknown>;
  const transmissionData = sample.transmissionData as Record<string, unknown>;

  return {
    number: toText(generalData.number, "24/2026"),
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
        vatRate: 22,
      },
    ],
    notes: "Pagamento a 30 giorni. Grazie per la collaborazione.",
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

const InvoiceEditorPage = () => {
  const [model, setModel] = useState<InvoiceEditorModel>(createInitialModel());
  const [draftStatus, setDraftStatus] = useState<InvoiceDraftStatus>("draft");

  const [supplierSuggestions, setSupplierSuggestions] = useState<CounterpartyRecord[]>([]);
  const [customerSuggestions, setCustomerSuggestions] = useState<CounterpartyRecord[]>([]);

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
    const grouped = new Map<number, VatRow>();

    linesWithTotals.forEach((line) => {
      const row = grouped.get(line.vatRate);
      if (!row) {
        grouped.set(line.vatRate, {
          vatRate: line.vatRate,
          taxableAmount: line.total,
          taxAmount: line.tax,
        });
        return;
      }

      row.taxableAmount = round2(row.taxableAmount + line.total);
      row.taxAmount = round2(row.taxAmount + line.tax);
    });

    return Array.from(grouped.values()).sort((left, right) => left.vatRate - right.vatRate);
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

  const addLine = () => {
    setModel((current) => ({
      ...current,
      lines: [
        ...current.lines,
        {
          id: crypto.randomUUID(),
          description: "Nuova prestazione",
          quantity: 1,
          unitPrice: 0,
          vatRate: 22,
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
      fiscalRegime: "RF01",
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
      totalAmount: grandTotal,
    },
    lineItems: linesWithTotals.map((line) => ({
      lineNumber: line.rowNumber,
      description: line.description,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      totalPrice: line.total,
      vatRate: line.vatRate,
    })),
    vatSummary,
  });

  const saveDraft = async () => {
    const ok = await createInvoiceDraftAction(buildPayload(), draftStatus);
    if (ok) {
      pushLog(`Bozza fattura ${model.number} salvata con editor WYSIWYG`);
    }
  };

  const printPdfA4 = () => {
    window.print();
    pushLog("Aperta finestra stampa/PDF in formato A4");
  };

  return (
    <section class="panel invoice-editor-panel">
      <header class="invoice-editor-header print-hidden">
        <div>
          <h2>Editor Fattura WYSIWYG</h2>
          <p class="muted">
            Modifica la fattura come in un gestionale: struttura contabile a sinistra e anteprima
            documento modificabile a destra.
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
            Salva bozza
          </button>
        </div>
      </header>

      <div class="invoice-editor-grid">
        <aside class="editor-sidebar print-hidden">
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

          <section class="editor-card">
            <h3>Fornitore</h3>
            <label>
              Ragione sociale
              <input
                type="text"
                value={model.supplier.companyName}
                onInput={(event) =>
                  updateSupplier("companyName", (event.currentTarget as HTMLInputElement).value)
                }
              />
            </label>

            {supplierSuggestions.length > 0 ? (
              <div class="autocomplete-list">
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

            <label>
              P.IVA
              <input
                type="text"
                value={model.supplier.vatCode}
                onInput={(event) => updateSupplier("vatCode", (event.currentTarget as HTMLInputElement).value)}
              />
            </label>
            <label>
              Indirizzo
              <input
                type="text"
                value={model.supplier.street}
                onInput={(event) => updateSupplier("street", (event.currentTarget as HTMLInputElement).value)}
              />
            </label>
          </section>

          <section class="editor-card">
            <h3>Cliente</h3>
            <label>
              Ragione sociale
              <input
                type="text"
                value={model.customer.companyName}
                onInput={(event) =>
                  updateCustomer("companyName", (event.currentTarget as HTMLInputElement).value)
                }
              />
            </label>

            {customerSuggestions.length > 0 ? (
              <div class="autocomplete-list">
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

            <label>
              P.IVA
              <input
                type="text"
                value={model.customer.vatCode}
                onInput={(event) => updateCustomer("vatCode", (event.currentTarget as HTMLInputElement).value)}
              />
            </label>
            <label>
              Indirizzo
              <input
                type="text"
                value={model.customer.street}
                onInput={(event) => updateCustomer("street", (event.currentTarget as HTMLInputElement).value)}
              />
            </label>
          </section>

          <section class="editor-card">
            <h3>Righe contabili</h3>
            <div class="actions">
              <button type="button" class="ghost" onClick={addLine}>
                Aggiungi riga
              </button>
            </div>
            {model.lines.map((line) => (
              <article key={line.id} class="line-editor-item">
                <label>
                  Descrizione
                  <input
                    type="text"
                    value={line.description}
                    onInput={(event) =>
                      updateLine(line.id, { description: (event.currentTarget as HTMLInputElement).value })
                    }
                  />
                </label>
                <div class="line-editor-row">
                  <label>
                    Qta
                    <input
                      type="text"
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
                  </label>
                  <label>
                    Prezzo
                    <input
                      type="text"
                      value={String(line.unitPrice)}
                      onInput={(event) =>
                        updateLine(line.id, {
                          unitPrice: sanitizeNumber(
                            (event.currentTarget as HTMLInputElement).value,
                            line.unitPrice
                          ),
                        })
                      }
                    />
                  </label>
                  <label>
                    IVA %
                    <input
                      type="text"
                      value={String(line.vatRate)}
                      onInput={(event) =>
                        updateLine(line.id, {
                          vatRate: sanitizeNumber(
                            (event.currentTarget as HTMLInputElement).value,
                            line.vatRate
                          ),
                        })
                      }
                    />
                  </label>
                </div>
                <div class="actions">
                  <button type="button" class="ghost danger" onClick={() => removeLine(line.id)}>
                    Rimuovi
                  </button>
                </div>
              </article>
            ))}
          </section>
        </aside>

        <article class="invoice-sheet">
          <header class="invoice-sheet-header">
            <h3>Fattura n. {model.number}</h3>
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

          <table class="sheet-lines">
            <thead>
              <tr>
                <th>#</th>
                <th>Descrizione</th>
                <th>Qta</th>
                <th>Prezzo</th>
                <th>IVA</th>
                <th>Totale</th>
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
                    <input
                      class="sheet-input numeric"
                      value={line.vatRate.toFixed(2)}
                      onInput={(event) =>
                        updateLine(line.id, {
                          vatRate: sanitizeNumber(
                            (event.currentTarget as HTMLInputElement).value,
                            line.vatRate
                          ),
                        })
                      }
                    />
                  </td>
                  <td class="numeric">{line.total.toFixed(2)}</td>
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
                  <th>Imponibile</th>
                  <th>Imposta</th>
                </tr>
              </thead>
              <tbody>
                {vatSummary.map((row) => (
                  <tr key={row.vatRate}>
                    <td>{row.vatRate.toFixed(2)}%</td>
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
