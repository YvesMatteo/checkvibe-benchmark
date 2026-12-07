"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function RequestForm({ listingId }: { listingId: number }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [note, setNote] = useState("");
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { location.href = "/login"; return; }
    await supabase.from("borrow_requests").insert({ listing_id: listingId, borrower_id: user.id, starts_on: from, ends_on: to, note });
    setDone(true);
  }

  if (done) return <p className="mt-6">Request sent. The lender will get back to you.</p>;
  return (
    <form onSubmit={submit} className="mt-6 flex flex-col gap-2">
      <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} required />
      <input type="date" value={to} onChange={(e) => setTo(e.target.value)} required />
      <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="What do you need it for?" />
      <button type="submit">Ask to borrow</button>
    </form>
  );
}
