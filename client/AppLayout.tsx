import { Route, Router } from "preact-iso";
import { useEffect } from "preact/hooks";
import NavItem from "./components/NavItem";
import { RequireAuth, RequireGuest } from "./components/RouteAccess";
import SessionBadge from "./components/SessionBadge";
import AuthPage from "./routes/AuthPage";
import CompaniesPage from "./routes/CompaniesPage";
import CounterpartiesPage from "./routes/CounterpartiesPage";
import DashboardPage from "./routes/DashboardPage";
import InvoiceDraftsPage from "./routes/InvoiceDraftsPage";
import InvoiceEditorPage from "./routes/InvoiceEditorPage";
import InvoicesPage from "./routes/InvoicesPage";
import NotFoundPage from "./routes/NotFoundPage";
import {
  bootstrapSession,
  pushLog,
  routeLoading,
  sessionState,
} from "./state/appState";

const AuthOnlyRoute = () => (
  <RequireGuest>
    <AuthPage />
  </RequireGuest>
);

const PrivateDashboardRoute = () => (
  <RequireAuth>
    <DashboardPage />
  </RequireAuth>
);

const PrivateCompaniesRoute = () => (
  <RequireAuth>
    <CompaniesPage />
  </RequireAuth>
);

const PrivateCounterpartiesRoute = () => (
  <RequireAuth>
    <CounterpartiesPage />
  </RequireAuth>
);

const PrivateInvoiceEditorRoute = () => (
  <RequireAuth>
    <InvoiceEditorPage />
  </RequireAuth>
);

const PrivateInvoiceDraftsRoute = () => (
  <RequireAuth>
    <InvoiceDraftsPage />
  </RequireAuth>
);

const PrivateInvoicesRoute = () => (
  <RequireAuth>
    <InvoicesPage />
  </RequireAuth>
);

const PrivateInvoiceEditRoute = (props: { id?: string }) => (
  <RequireAuth>
    <InvoiceEditorPage id={props.id} />
  </RequireAuth>
);

const AppLayout = () => {
  const authenticated = sessionState.value === "authenticated";

  useEffect(() => {
    void bootstrapSession();
  }, []);

  return (
    <main class="app-shell">
      <header class="topbar">
        <div>
          <h1>conteggio.it</h1>
          <p>Fatture elettroniche semplici, senza passaggi tecnici.</p>
        </div>
        <div class="topbar-meta">
          <SessionBadge />
          {authenticated ? <span class="path-pill">Area riservata</span> : null}
        </div>
      </header>

      <nav class="panel nav-panel">
        {authenticated ? (
          <>
            <NavItem href="/" label="Dashboard" />
            <NavItem href="/anagrafiche" label="Anagrafiche" />
            <NavItem href="/aziende" label="Aziende" />
            <NavItem href="/fatture" label="Fatture" />
            <NavItem href="/fatture/editor" label="Nuova fattura" />
            <NavItem href="/auth" label="Profilo" />
          </>
        ) : (
          <NavItem href="/auth" label="Accesso" />
        )}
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
        <Route path="/" component={PrivateDashboardRoute} />
        <Route path="/auth" component={AuthOnlyRoute} />
        <Route path="/anagrafiche" component={PrivateCounterpartiesRoute} />
        <Route path="/aziende" component={PrivateCompaniesRoute} />
        <Route path="/fatture" component={PrivateInvoicesRoute} />
        <Route path="/fatture/editor" component={PrivateInvoiceEditorRoute} />
        <Route path="/fatture/bozze" component={PrivateInvoiceDraftsRoute} />
        <Route path="/fatture/:id" component={PrivateInvoiceEditRoute} />
        <Route default component={NotFoundPage} />
      </Router>
    </main>
  );
};

export default AppLayout;
