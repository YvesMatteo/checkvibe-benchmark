import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, setToken } from "../api.js";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  async function submit(e) {
    e.preventDefault();
    const r = await api("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
    if (!r.ok) return setError(r.data?.error ?? "Could not sign in");
    setToken(r.data.token);
    navigate(r.data.user.role === "teacher" ? "/teacher" : "/decks");
  }

  return (
    <form onSubmit={submit}>
      <h1>Log in</h1>
      {error && <p role="alert">{error}</p>}
      <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
      <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
      <button>Log in</button>
    </form>
  );
}
