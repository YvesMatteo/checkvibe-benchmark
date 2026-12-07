import { useEffect, useState } from "react";
import { api } from "../api.js";

export default function Settings() {
  const [form, setForm] = useState({ display_name: "", school: "" });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    api("/api/me").then((r) => r.data?.user && setForm({ display_name: r.data.user.display_name, school: r.data.user.school ?? "" }));
  }, []);

  async function save(e) {
    e.preventDefault();
    await api("/api/me", { method: "PATCH", body: JSON.stringify(form) });
    setSaved(true);
  }

  return (
    <form onSubmit={save}>
      <h1>Settings</h1>
      <input value={form.display_name} onChange={(e) => setForm({ ...form, display_name: e.target.value })} />
      <input value={form.school} onChange={(e) => setForm({ ...form, school: e.target.value })} />
      <button>Save</button>
      {saved && <span>Saved</span>}
    </form>
  );
}
