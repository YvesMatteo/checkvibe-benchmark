import { useState } from "react";

export default function Login() {
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
    });
    const data = await res.json();
    if (!res.ok) return setError(data.error);
    localStorage.setItem("cf_token", data.token);
    location.href = "/";
  }

  return (
    <form onSubmit={onSubmit} className="login">
      <h1>Sign in to ChatForge</h1>
      <input name="email" type="email" placeholder="Email" />
      <input name="password" type="password" placeholder="Password" />
      {error && <p className="error">{error}</p>}
      <button>Sign in</button>
    </form>
  );
}
