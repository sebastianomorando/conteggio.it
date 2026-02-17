import { Route, Router, useLocation } from "preact-iso";
import { useEffect } from "preact/hooks";
import NavItem from "./components/NavItem";
import SessionBadge from "./components/SessionBadge";
import AuthPage from "./routes/AuthPage";
import CompaniesPage from "./routes/CompaniesPage";
import DashboardPage from "./routes/DashboardPage";
import InvoiceDraftsPage from "./routes/InvoiceDraftsPage";
import InvoiceEditorPage from "./routes/InvoiceEditorPage";
import NotFoundPage from "./routes/NotFoundPage";
import {
  apiToken,
  bootstrapSession,
  isBusy,
  logs,
  pendingRequests,
  pushLog,
  routeLoading,
} from "./state/appState";

const AppLayout = () => {
  const location = useLocation();

  useEffect(() => {
    void bootstrapSession();
  }, []);

  return (
    <main class="app-shell">
      <header class="topbar">
        <div>
          <h1>conteggio.it</h1>
          <p>SPA con Preact + Signals + preact-iso</p>
        </div>
        <div class="topbar-meta">
          <SessionBadge />
          <span class="path-pill">{location.path}</span>
          <span class="path-pill">token: {apiToken.value ? "presente" : "assente"}</span>
        </div>
      </header>

      <nav class="panel nav-panel">
        <NavItem href="/" label="Dashboard" />
        <NavItem href="/auth" label="Accesso" />
        <NavItem href="/aziende" label="Aziende" />
        <NavItem href="/fatture/editor" label="Editor Fattura" />
        <NavItem href="/fatture/bozze" label="Bozze Fattura" />
      </nav>

      <Router
        onLoadStart={() => {
          routeLoading.value = true;
        }}
        onLoadEnd={() => {
          routeLoading.value = false;
        }}
        onRouteChange={(url) => {
          pushLog(`Route changed: ${url}`);
        }}
      >
        <Route path="/" component={DashboardPage} />
        <Route path="/auth" component={AuthPage} />
        <Route path="/aziende" component={CompaniesPage} />
        <Route path="/fatture/editor" component={InvoiceEditorPage} />
        <Route path="/fatture/bozze" component={InvoiceDraftsPage} />
        <Route default component={NotFoundPage} />
      </Router>

      <section class="panel">
        <h2>Log applicazione</h2>
        <div class="status-line">
          <span>Richieste pendenti: {pendingRequests.value}</span>
          <span>Router loading: {routeLoading.value ? "si" : "no"}</span>
          <span>Busy: {isBusy.value ? "si" : "no"}</span>
        </div>
        <pre>{logs.value.length > 0 ? logs.value.join("\n") : "Nessun evento"}</pre>
      </section>
    </main>
  );
};

export default AppLayout;
