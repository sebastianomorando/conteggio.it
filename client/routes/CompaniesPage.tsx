import { useState } from "preact/hooks";
import {
  companies,
  createCompanyAction,
  fetchCompanies,
  setDefaultCompanyAction,
} from "../state/appState";

const CompaniesPage = () => {
  const [name, setName] = useState("");
  const [vatCode, setVatCode] = useState("");

  const createCompany = async (event: Event) => {
    event.preventDefault();

    const ok = await createCompanyAction(name, vatCode);
    if (ok) {
      setName("");
      setVatCode("");
    }
  };

  return (
    <section class="panel">
      <h2>Aziende</h2>

      <form onSubmit={createCompany}>
        <label>
          Nome azienda
          <input
            type="text"
            value={name}
            onInput={(event) => setName((event.currentTarget as HTMLInputElement).value)}
            required
          />
        </label>
        <label>
          P.IVA
          <input
            type="text"
            value={vatCode}
            onInput={(event) => setVatCode((event.currentTarget as HTMLInputElement).value)}
          />
        </label>
        <div class="actions">
          <button type="submit">Crea azienda</button>
          <button type="button" class="ghost" onClick={() => void fetchCompanies()}>
            Aggiorna elenco
          </button>
        </div>
      </form>

      <div class="list-grid">
        {companies.value.map((company) => (
          <article class="list-card" key={company.id}>
            <h3>{company.name}</h3>
            <p class="muted">Ruolo: {company.role}</p>
            <p class="muted">P.IVA: {company.vat_code || "n/d"}</p>
            <p class="muted">Stato: {company.is_default ? "predefinita" : "secondaria"}</p>
            <div class="actions">
              <button
                type="button"
                class="ghost"
                disabled={company.is_default}
                onClick={() => void setDefaultCompanyAction(company.id)}
              >
                Imposta predefinita
              </button>
            </div>
          </article>
        ))}
      </div>

      {companies.value.length === 0 ? <p class="muted">Nessuna azienda caricata.</p> : null}
    </section>
  );
};

export default CompaniesPage;
