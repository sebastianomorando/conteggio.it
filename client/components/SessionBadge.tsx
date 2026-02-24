import { sessionState } from "../state/appState";

const SessionBadge = () => {
  const tone =
    sessionState.value === "authenticated"
      ? "ok"
      : sessionState.value === "booting"
        ? "warn"
        : "off";

  const text =
    sessionState.value === "authenticated"
      ? "Accesso attivo"
      : sessionState.value === "booting"
        ? "Verifica sessione"
        : "Accesso richiesto";

  return <span class={`session-badge ${tone}`}>{text}</span>;
};

export default SessionBadge;
