import { useEffect, useMemo, useState } from "preact/hooks";
import { counterparties, fetchCounterparties } from "../state/appState";

type RoleFilter = "all" | "supplier" | "customer";

const CounterpartiesPage = () => {
  const [query, setQuery] = useState("");
  const [role, setRole] = useState<RoleFilter>("all");

  const loadCounterparties = async () => {
    await fetchCounterparties({
      q: query.trim() || undefined,
      role: role === "all" ? undefined : role,
      limit: 100,
    });
  };

  useEffect(() => {
    void loadCounterparties();
  }, []);

  const supplierCount = useMemo(
    () => counterparties.value.filter((row) => row.is_supplier).length,
    [counterparties.value]
  );
  const customerCount = useMemo(
    () => counterparties.value.filter((row) => row.is_customer).length,
    [counterparties.value]
  );

  return (
    <section class="panel">
      <h2>Anagrafiche</h2>
      <p class="muted">Archivio controparti (fornitori e clienti) derivato da bozze e aziende.</p>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void loadCounterparties();
        }}
      >
        <label>
          Cerca
          <input
            type="text"
            placeholder="Nome, P.IVA, citta..."
            value={query}
            onInput={(event) => setQuery((event.currentTarget as HTMLInputElement).value)}
          />
        </label>
        <label>
          Ruolo
          <select
            value={role}
            onChange={(event) => setRole((event.currentTarget as HTMLSelectElement).value as RoleFilter)}
          >
            <option value="all">Tutti</option>
            <option value="supplier">Solo fornitori</option>
            <option value="customer">Solo clienti</option>
          </select>
        </label>
        <div class="actions">
          <button type="submit">Filtra</button>
          <button type="button" class="ghost" onClick={() => void loadCounterparties()}>
            Aggiorna elenco
          </button>
        </div>
      </form>

      <div class="stats-grid">
        <article class="stat-card">
          <h3>Record</h3>
          <p>{counterparties.value.length}</p>
        </article>
        <article class="stat-card">
          <h3>Fornitori</h3>
          <p>{supplierCount}</p>
        </article>
        <article class="stat-card">
          <h3>Clienti</h3>
          <p>{customerCount}</p>
        </article>
      </div>

      <div class="list-grid">
        {counterparties.value.map((row) => (
          <article class="list-card" key={row.id}>
            <h3>{row.name}</h3>
            <p class="muted">P.IVA: {row.vat_code || "n/d"}</p>
            <p class="muted">CF: {row.tax_code || "n/d"}</p>
            <p class="muted">
              Sede: {[row.street, row.city, row.province].filter(Boolean).join(", ") || "n/d"}
            </p>
            <p class="muted">
              Ruoli: {row.is_supplier ? "fornitore" : ""}{row.is_supplier && row.is_customer ? " / " : ""}
              {row.is_customer ? "cliente" : ""}
            </p>
            <p class="muted">Fonte: {row.source}</p>
            <p class="muted">Aggiornata: {new Date(row.updated_at).toLocaleString("it-IT")}</p>
          </article>
        ))}
      </div>

      {counterparties.value.length === 0 ? (
        <p class="muted">Nessuna anagrafica trovata. Prova ad aggiornare o cambiare filtri.</p>
      ) : null}
    </section>
  );
};

export default CounterpartiesPage;
