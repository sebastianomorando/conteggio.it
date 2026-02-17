import { useState } from "preact/hooks";
import {
  createInvoiceDraftAction,
  createSamplePayload,
  deleteDraftAction,
  drafts,
  fetchDrafts,
  markDraftReadyToSendAction,
  pushLog,
  statusOptions,
} from "../state/appState";
import type { InvoiceDraftStatus } from "../types";

const InvoiceDraftsPage = () => {
  const [status, setStatus] = useState<InvoiceDraftStatus>("draft");
  const [payloadText, setPayloadText] = useState(() =>
    JSON.stringify(createSamplePayload(), null, 2)
  );

  const submitDraft = async (event: Event) => {
    event.preventDefault();

    let payload: unknown;
    try {
      payload = JSON.parse(payloadText);
    } catch (error) {
      const message = error instanceof Error ? error.message : "JSON non valido";
      pushLog(`JSON payload non valido: ${message}`);
      return;
    }

    await createInvoiceDraftAction(payload, status);
  };

  return (
    <section class="panel">
      <h2>Bozze Fattura</h2>

      <form onSubmit={submitDraft}>
        <label>
          Stato iniziale
          <select
            value={status}
            onChange={(event) =>
              setStatus((event.currentTarget as HTMLSelectElement).value as InvoiceDraftStatus)
            }
          >
            {statusOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
        <label>
          Payload JSON
          <textarea
            rows={12}
            value={payloadText}
            onInput={(event) => setPayloadText((event.currentTarget as HTMLTextAreaElement).value)}
          />
        </label>
        <div class="actions">
          <button type="submit">Crea bozza</button>
          <button
            type="button"
            class="ghost"
            onClick={() => setPayloadText(JSON.stringify(createSamplePayload(), null, 2))}
          >
            Carica template
          </button>
          <button type="button" class="ghost" onClick={() => void fetchDrafts()}>
            Aggiorna elenco
          </button>
        </div>
      </form>

      <div class="list-grid">
        {drafts.value.map((draft) => (
          <article class="list-card" key={draft.id}>
            <h3>{draft.id}</h3>
            <p class="muted">Status: {draft.status}</p>
            <p class="muted">Company: {draft.company_id}</p>
            <p class="muted">Aggiornata: {new Date(draft.updated_at).toLocaleString("it-IT")}</p>
            <p class="muted">Validation errors: {draft.validation_errors.length}</p>
            <div class="actions">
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
          </article>
        ))}
      </div>

      {drafts.value.length === 0 ? <p class="muted">Nessuna bozza caricata.</p> : null}
    </section>
  );
};

export default InvoiceDraftsPage;
