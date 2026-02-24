import { useState } from "preact/hooks";
import { handleLogin, handleLogout, handleRegister } from "../state/appState";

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

  return (
    <section class="panel">
      <h2>Accesso</h2>
      <p class="muted">Dopo il login verrai reindirizzato nell'area riservata.</p>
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
          <button type="submit">Login</button>
          <button type="button" class="ghost" onClick={() => void submitRegister()}>
            Registrati
          </button>
          <button type="button" class="ghost" onClick={() => void handleLogout()}>
            Logout
          </button>
        </div>
      </form>
    </section>
  );
};

export default AuthPage;
