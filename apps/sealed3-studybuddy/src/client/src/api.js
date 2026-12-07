const BASE = import.meta.env.VITE_API_URL || "";

let token = localStorage.getItem("sb_token");

export function setToken(t) {
  token = t;
  if (t) localStorage.setItem("sb_token", t);
  else localStorage.removeItem("sb_token");
}

export async function api(path, options = {}) {
  const res = await fetch(BASE + path, {
    credentials: "include",
    ...options,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers },
  });
  if (res.status === 401 && path !== "/api/auth/refresh") {
    const r = await fetch(BASE + "/api/auth/refresh", { method: "POST", credentials: "include" });
    if (r.ok) {
      setToken((await r.json()).token);
      return api(path, options);
    }
  }
  return { status: res.status, ok: res.ok, data: await res.json().catch(() => null) };
}
