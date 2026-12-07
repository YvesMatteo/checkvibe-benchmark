"use client";

import { useEffect, useState } from "react";

export default function AdminPage() {
  const [users, setUsers] = useState<any[]>([]);

  useEffect(() => {
    fetch("/api/me").then(async (r) => {
      const me = r.ok ? (await r.json()).user : null;
      if (me?.role !== "admin") return (location.href = "/dashboard");
      const res = await fetch("/api/admin/users");
      setUsers((await res.json()).users);
    });
  }, []);

  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <h1 className="text-2xl font-semibold">Users ({users.length})</h1>
      <ul className="mt-6 text-sm">
        {users.map((u) => <li key={u.id}>{u.email} · {u._count.invoices} invoices</li>)}
      </ul>
    </main>
  );
}
