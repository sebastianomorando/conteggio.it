import { ErrorBoundary, hydrate, LocationProvider } from "preact-iso";
import AppLayout from "./AppLayout";
import { pushLog } from "./state/appState";

const App = () => (
  <LocationProvider>
    <ErrorBoundary onError={(error) => pushLog(`Errore runtime: ${error.message}`)}>
      <AppLayout />
    </ErrorBoundary>
  </LocationProvider>
);

hydrate(<App />, document.getElementById("app")!);
