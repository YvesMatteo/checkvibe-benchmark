"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Row = { id: number; status: string; starts_on: string; ends_on: string; listing: { id: number; title: string } };

export default function RequestsPage() {
  const [rows, setRows] = useState<Row[]>([]);
  useEffect(() => {
    fetch("/api/requests").then((r) => r.json()).then((b) => setRows(b.requests ?? []));
  }, []);
  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="text-2xl font-semibold">Your requests</h1>
      <ul className="mt-6 divide-y">
        {rows.map((r) => (
          <li key={r.id} className="py-3">
            <Link href={`/requests/${r.id}`}>{r.listing.title}</Link> · {r.starts_on} to {r.ends_on} · {r.status}
          </li>
        ))}
      </ul>
    </main>
  );
}
