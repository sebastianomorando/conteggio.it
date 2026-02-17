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
      ? "Autenticato"
      : sessionState.value === "booting"
        ? "Bootstrap"
        : "Guest";

  return <span class={`session-badge ${tone}`}>{text}</span>;
};

export default SessionBadge;
