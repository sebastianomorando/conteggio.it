import { companies, counterparties, defaultCompany, drafts, sessionState } from "../state/appState";

const DashboardPage = () => {
  const companyCount = companies.value.length;
  const draftCount = drafts.value.length;
  const counterpartyCount = counterparties.value.length;

  return (
    <section class="panel">
      <h2>Dashboard</h2>
      <p class="muted">Panoramica rapida delle anagrafiche e delle fatture.</p>

      <div class="stats-grid">
        <article class="stat-card">
          <h3>Accesso</h3>
          <p>{sessionState.value === "authenticated" ? "Attivo" : "Non attivo"}</p>
        </article>
        <article class="stat-card">
          <h3>Aziende</h3>
          <p>{companyCount}</p>
        </article>
        <article class="stat-card">
          <h3>Fatture</h3>
          <p>{draftCount}</p>
        </article>
        <article class="stat-card">
          <h3>Azienda predefinita</h3>
          <p>{defaultCompany.value?.name || "Non impostata"}</p>
        </article>
        <article class="stat-card">
          <h3>Anagrafiche</h3>
          <p>{counterpartyCount}</p>
        </article>
      </div>

      <div class="actions">
        <a href="/anagrafiche" class="button-link">Apri anagrafiche</a>
        <a href="/aziende" class="button-link">Apri aziende</a>
        <a href="/fatture" class="button-link">Apri fatture</a>
        <a href="/fatture/editor" class="button-link">Crea fattura</a>
      </div>
    </section>
  );
};

export default DashboardPage;
