import { useEffect, useMemo } from "preact/hooks";
import {
  deleteDraftAction,
  drafts,
  fetchDrafts,
  markDraftReadyToSendAction,
} from "../state/appState";

interface InvoiceDetailsPageProps {
  id?: string;
}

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

const InvoiceDetailsPage = ({ id }: InvoiceDetailsPageProps) => {
  const decodedId = id ? decodeURIComponent(id) : "";

  useEffect(() => {
    if (drafts.value.length > 0) {
      return;
    }
    void fetchDrafts(true);
  }, [decodedId]);

  const draft = useMemo(
    () => drafts.value.find((entry) => entry.id === decodedId) || null,
    [decodedId, drafts.value]
  );

  if (!decodedId) {
    return (
      <section class="panel">
        <h2>Dettaglio fattura</h2>
        <p class="muted">ID bozza non valido.</p>
        <a class="button-link" href="/fatture">
          Torna alla lista
        </a>
      </section>
    );
  }

  if (!draft) {
    return (
      <section class="panel">
        <h2>Dettaglio fattura</h2>
        <p class="muted">Bozza non trovata. Potrebbe essere stata eliminata.</p>
        <div class="actions">
          <button type="button" onClick={() => void fetchDrafts()}>
            Ricarica elenco
          </button>
          <a class="button-link" href="/fatture">
            Torna alla lista
          </a>
        </div>
      </section>
    );
  }

  const generalData = readGeneralData(draft.payload);
  const subject = toText(generalData?.subject) || "Senza soggetto";
  const number = toText(generalData?.number) || "-";

  return (
    <section class="panel">
      <h2>Dettaglio fattura</h2>
      <p class="muted">{subject}</p>
      <p class="muted">Numero: {number}</p>
      <p class="muted">Bozza: {draft.id}</p>
      <p class="muted">Status: {draft.status}</p>
      <p class="muted">Company: {draft.company_id}</p>
      <p class="muted">Creata: {new Date(draft.created_at).toLocaleString("it-IT")}</p>
      <p class="muted">Aggiornata: {new Date(draft.updated_at).toLocaleString("it-IT")}</p>

      <div class="actions">
        <a class="button-link" href="/fatture">
          Torna alla lista
        </a>
        <a class="button-link" href="/fatture/editor">
          Apri editor
        </a>
        <button
          type="button"
          class="ghost"
          disabled={draft.status === "ready-to-send" || draft.status === "sent"}
          onClick={() => void markDraftReadyToSendAction(draft.id)}
        >
          Segna ready-to-send
        </button>
        <button
          type="button"
          class="ghost danger"
          onClick={() => void deleteDraftAction(draft.id)}
        >
          Elimina
        </button>
      </div>

      <h3>Errori validazione</h3>
      <pre>
        {draft.validation_errors.length > 0
          ? JSON.stringify(draft.validation_errors, null, 2)
          : "Nessun errore"}
      </pre>

      <h3>Payload FatturaPA</h3>
      <pre>{JSON.stringify(draft.payload, null, 2)}</pre>
    </section>
  );
};

export default InvoiceDetailsPage;
