"use client";

import { use, useEffect, useState } from "react";

export default function RequestDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [req, setReq] = useState<Record<string, any> | null>(null);
  const [messages, setMessages] = useState<{ id: number; body: string }[]>([]);

  useEffect(() => {
    fetch(`/api/requests/${id}`).then((r) => r.json()).then((b) => setReq(b.request ?? null));
    fetch(`/api/messages/${id}`).then((r) => r.json()).then((b) => setMessages(b.messages ?? []));
  }, [id]);

  if (!req) return null;
  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="text-2xl font-semibold">{req.listing?.title}</h1>
      <p>{req.starts_on} to {req.ends_on} · {req.status}</p>
      {req.status === "accepted" && <p>Pickup: {req.lender?.home_address} · {req.lender?.phone}</p>}
      <ul className="mt-6">{messages.map((m) => <li key={m.id}>{m.body}</li>)}</ul>
    </main>
  );
}
