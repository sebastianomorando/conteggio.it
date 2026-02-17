import { companies, defaultCompany, drafts, profile, sessionState } from "../state/appState";

const DashboardPage = () => {
  const companyCount = companies.value.length;
  const draftCount = drafts.value.length;

  return (
    <section class="panel">
      <h2>Dashboard</h2>
      <p class="muted">
        SPA Preact attiva con routing client-side (`preact-iso`) e stato centralizzato
        (`@preact/signals`).
      </p>

      <div class="stats-grid">
        <article class="stat-card">
          <h3>Sessione</h3>
          <p>{sessionState.value}</p>
        </article>
        <article class="stat-card">
          <h3>Aziende</h3>
          <p>{companyCount}</p>
        </article>
        <article class="stat-card">
          <h3>Bozze Fattura</h3>
          <p>{draftCount}</p>
        </article>
        <article class="stat-card">
          <h3>Default Company</h3>
          <p>{defaultCompany.value?.name || "Nessuna"}</p>
        </article>
      </div>

      <div class="actions">
        <a href="/auth" class="button-link">Gestione accesso</a>
        <a href="/aziende" class="button-link">Gestione aziende</a>
        <a href="/fatture/editor" class="button-link">Editor fattura</a>
        <a href="/fatture/bozze" class="button-link">Bozze fattura</a>
      </div>

      <pre>{JSON.stringify(profile.value, null, 2) || "Profilo non disponibile"}</pre>
    </section>
  );
};

export default DashboardPage;
