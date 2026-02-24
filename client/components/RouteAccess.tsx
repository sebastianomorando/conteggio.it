import type { ComponentChildren } from "preact";
import { useEffect } from "preact/hooks";
import { useLocation } from "preact-iso";
import { sessionState } from "../state/appState";

interface GateProps {
  children: ComponentChildren;
}

const sanitizeNextPath = (nextPath: string | undefined): string => {
  if (!nextPath || !nextPath.startsWith("/") || nextPath.startsWith("//")) {
    return "/";
  }

  if (nextPath.startsWith("/auth")) {
    return "/";
  }

  return nextPath;
};

export const RequireAuth = ({ children }: GateProps) => {
  const location = useLocation();

  useEffect(() => {
    if (sessionState.value !== "guest") {
      return;
    }

    const next = encodeURIComponent(location.path);
    location.route(`/auth?next=${next}`, true);
  }, [location, location.path, sessionState.value]);

  if (sessionState.value === "booting") {
    return (
      <section class="panel">
        <h2>Verifica sessione</h2>
        <p class="muted">Controllo credenziali in corso...</p>
      </section>
    );
  }

  if (sessionState.value !== "authenticated") {
    return (
      <section class="panel">
        <h2>Accesso richiesto</h2>
        <p class="muted">Reindirizzamento alla pagina di login...</p>
      </section>
    );
  }

  return <>{children}</>;
};

export const RequireGuest = ({ children }: GateProps) => {
  const location = useLocation();

  useEffect(() => {
    if (sessionState.value !== "authenticated") {
      return;
    }

    location.route(sanitizeNextPath(location.query.next), true);
  }, [location, location.query.next, sessionState.value]);

  if (sessionState.value === "booting") {
    return (
      <section class="panel">
        <h2>Verifica sessione</h2>
        <p class="muted">Controllo credenziali in corso...</p>
      </section>
    );
  }

  if (sessionState.value === "authenticated") {
    return (
      <section class="panel">
        <h2>Login completato</h2>
        <p class="muted">Accesso effettuato, apertura area riservata...</p>
      </section>
    );
  }

  return <>{children}</>;
};
