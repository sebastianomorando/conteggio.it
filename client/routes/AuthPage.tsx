import { useState } from "preact/hooks";
import {
  apiToken,
  generateApiTokenAction,
  handleLogin,
  handleLogout,
  handleRegister,
  isBusy,
  profile,
  revokeApiTokenAction,
  sessionState,
} from "../state/appState";

const AuthPage = () => {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const submitLogin = async (event: Event) => {
    event.preventDefault();
    const ok = await handleLogin(username.trim(), password);
    if (ok) {
      setPassword("");
    }
  };

  const submitRegister = async () => {
    const ok = await handleRegister(username.trim(), email.trim(), password);
    if (ok) {
      setPassword("");
    }
  };

  const authenticated = sessionState.value === "authenticated";
  const isAdmin = profile.value?.role === "admin";

  return (
    <section class="panel">
      <h2>{authenticated ? "Profilo" : "Accesso"}</h2>
      <p class="muted">Dopo il login verrai reindirizzato nell'area riservata.</p>

      {!authenticated ? (
        <form onSubmit={submitLogin}>
          <label>
            Username o email
            <input
              type="text"
              value={username}
              onInput={(event) => setUsername((event.currentTarget as HTMLInputElement).value)}
              required
            />
          </label>
          <label>
            Email (solo registrazione)
            <input
              type="email"
              value={email}
              onInput={(event) => setEmail((event.currentTarget as HTMLInputElement).value)}
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={password}
              onInput={(event) => setPassword((event.currentTarget as HTMLInputElement).value)}
              required
            />
          </label>
          <div class="actions">
            <button type="submit" disabled={isBusy.value}>Login</button>
            <button type="button" class="ghost" onClick={() => void submitRegister()}>
              Registrati
            </button>
          </div>
        </form>
      ) : (
        <>
          <p>
            Accesso attivo come <strong>{profile.value?.username}</strong> ({profile.value?.role})
          </p>

          {isAdmin ? (
            <article class="panel" style="margin-top: 1rem;">
              <h3>Setup tecnico (admin)</h3>
              <p class="muted">Gestione token API per integrazioni tecniche on-prem.</p>
              <label>
                API Token
                <input type="text" readOnly value={apiToken.value ?? "Nessun token generato"} />
              </label>
              <div class="actions">
                <button type="button" onClick={() => void generateApiTokenAction()}>
                  Genera token
                </button>
                <button type="button" class="ghost" onClick={() => void revokeApiTokenAction()}>
                  Revoca token
                </button>
              </div>
            </article>
          ) : (
            <p class="muted">Ruolo utente operativo: nessun accesso ai token API admin.</p>
          )}

          <div class="actions" style="margin-top: 1rem;">
            <button type="button" class="ghost" onClick={() => void handleLogout()}>
              Logout
            </button>
          </div>
        </>
      )}
    </section>
  );
};

export default AuthPage;
