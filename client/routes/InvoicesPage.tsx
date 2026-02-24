import { useEffect, useMemo, useState } from "preact/hooks";
import {
  deleteDraftAction,
  drafts,
  fetchDrafts,
  importInvoiceDraftsFromXmlBatchAction,
  markDraftReadyToSendAction,
  statusOptions,
} from "../state/appState";
import type { InvoiceDraftStatus } from "../types";
import type { BulkXmlImportResult } from "../state/appState";

type StatusFilter = "all" | InvoiceDraftStatus;

const statusLabels: Record<InvoiceDraftStatus, string> = {
  draft: "Bozza",
  validated: "Validata",
  "ready-to-send": "Pronta per invio",
  sent: "Inviata",
};

const toText = (value: unknown): string | null => {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
};

const readGeneralData = (payload: unknown): Record<string, unknown> | null => {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return null;
  }

  const generalData = (payload as Record<string, unknown>).generalData;
  if (!generalData || typeof generalData !== "object" || Array.isArray(generalData)) {
    return null;
  }

  return generalData as Record<string, unknown>;
};

const InvoicesPage = () => {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");
  const [selectedXmlFiles, setSelectedXmlFiles] = useState<File[]>([]);
  const [importStatus, setImportStatus] = useState<InvoiceDraftStatus>("draft");
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<BulkXmlImportResult | null>(null);

  useEffect(() => {
    void fetchDrafts(true);
  }, []);

  const visibleDrafts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return drafts.value.filter((draft) => {
      if (statusFilter !== "all" && draft.status !== statusFilter) {
        return false;
      }

      if (!query) {
        return true;
      }

      const generalData = readGeneralData(draft.payload);
      const subject = (toText(generalData?.subject) || "").toLowerCase();
      const number = (toText(generalData?.number) || "").toLowerCase();
      return draft.id.toLowerCase().includes(query) || subject.includes(query) || number.includes(query);
    });
  }, [statusFilter, search, drafts.value]);

  const importXml = async (event: Event) => {
    event.preventDefault();
    if (selectedXmlFiles.length === 0 || importing) {
      return;
    }

    setImporting(true);
    setImportResult(null);
    try {
      const entries = await Promise.all(
        selectedXmlFiles.map(async (file) => ({
          fileName: file.name,
          xmlContent: await file.text(),
        }))
      );

      const result = await importInvoiceDraftsFromXmlBatchAction(entries, importStatus);
      setImportResult(result);
      if (result.failed === 0) {
        setSelectedXmlFiles([]);
      }
    } finally {
      setImporting(false);
    }
  };

  return (
    <section class="panel">
      <h2>Fatture</h2>
      <p class="muted">Cerca una fattura, aprila in modifica o importa un XML FatturaPA.</p>

      <form onSubmit={importXml}>
        <label>
          Importa file XML fatture (singolo o massivo)
          <input
            type="file"
            accept=".xml,application/xml,text/xml"
            multiple
            onChange={(event) => {
              const input = event.currentTarget as HTMLInputElement;
              const files = input.files ? Array.from(input.files) : [];
              setSelectedXmlFiles(files);
            }}
          />
        </label>
        <p class="muted">
          File selezionati: {selectedXmlFiles.length}
        </p>
        <label>
          Stato iniziale dopo import
          <select
            value={importStatus}
            onChange={(event) =>
              setImportStatus((event.currentTarget as HTMLSelectElement).value as InvoiceDraftStatus)
            }
          >
            {statusOptions.map((status) => (
              <option key={status} value={status}>
                {statusLabels[status]}
              </option>
            ))}
          </select>
        </label>
        <div class="actions">
          <button type="submit" disabled={selectedXmlFiles.length === 0 || importing}>
            {importing
              ? `Import in corso (${selectedXmlFiles.length})...`
              : selectedXmlFiles.length > 1
                ? `Importa ${selectedXmlFiles.length} XML`
                : "Importa XML"}
          </button>
          <button type="button" class="ghost" onClick={() => void fetchDrafts()}>
            Aggiorna elenco
          </button>
        </div>
      </form>

      {importResult ? (
        <article class="list-card">
          <h3>Esito import</h3>
          <p class="muted">
            Importate {importResult.imported} fatture su {importResult.total}. Errori: {importResult.failed}.
          </p>
          {importResult.failures.length > 0 ? (
            <>
              <h4>File non importati</h4>
              <ul>
                {importResult.failures.slice(0, 15).map((failure, index) => (
                  <li key={`${failure.fileName}-${index}`}>
                    {failure.fileName}: {failure.reason}
                  </li>
                ))}
              </ul>
              {importResult.failures.length > 15 ? (
                <p class="muted">Mostrati i primi 15 errori.</p>
              ) : null}
            </>
          ) : null}
        </article>
      ) : null}

      <form
        onSubmit={(event) => {
          event.preventDefault();
        }}
      >
        <label>
          Cerca
          <input
            type="text"
            placeholder="Cerca per soggetto, numero o ID"
            value={search}
            onInput={(event) => setSearch((event.currentTarget as HTMLInputElement).value)}
          />
        </label>
        <label>
          Stato
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter((event.currentTarget as HTMLSelectElement).value as StatusFilter)}
          >
            <option value="all">Tutti</option>
            {statusOptions.map((status) => (
              <option key={status} value={status}>
                {statusLabels[status]}
              </option>
            ))}
          </select>
        </label>
      </form>

      <div class="list-grid">
        {visibleDrafts.map((draft) => {
          const generalData = readGeneralData(draft.payload);
          const subject = toText(generalData?.subject) || "Senza soggetto";
          const number = toText(generalData?.number) || "-";

          return (
            <article class="list-card" key={draft.id}>
              <h3>{subject}</h3>
              <p class="muted">Numero: {number}</p>
              <p class="muted">ID: {draft.id}</p>
              <p class="muted">Stato: {statusLabels[draft.status]}</p>
              <p class="muted">Aggiornata: {new Date(draft.updated_at).toLocaleString("it-IT")}</p>
              <p class="muted">Errori controllo: {draft.validation_errors.length}</p>
              <div class="actions">
                <a class="button-link" href={`/fatture/${encodeURIComponent(draft.id)}`}>
                  Apri editor
                </a>
                <button
                  type="button"
                  class="ghost"
                  disabled={draft.status === "ready-to-send" || draft.status === "sent"}
                  onClick={() => void markDraftReadyToSendAction(draft.id)}
                >
                  Imposta pronta per invio
                </button>
                <button
                  type="button"
                  class="ghost danger"
                  onClick={() => void deleteDraftAction(draft.id)}
                >
                  Elimina
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {visibleDrafts.length === 0 ? (
        <p class="muted">Nessuna fattura trovata con i filtri correnti.</p>
      ) : null}
    </section>
  );
};

export default InvoicesPage;
