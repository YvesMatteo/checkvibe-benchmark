"use client";

import { useState } from "react";

export default function Settings() {
  const [name, setName] = useState("");
  const [saved, setSaved] = useState(false);
  async function save() {
    const r = await fetch("/api/profile", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ full_name: name }) });
    setSaved(r.ok);
  }
  return (
    <main className="mx-auto max-w-md px-6 py-10">
      <h1 className="text-2xl font-semibold">Settings</h1>
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" className="mt-4 w-full rounded border px-3 py-2" />
      <button onClick={save} className="mt-3 rounded bg-stone-900 px-4 py-2 text-white">Save</button>
      {saved && <p className="text-sm text-stone-500">Saved</p>}
    </main>
  );
}
