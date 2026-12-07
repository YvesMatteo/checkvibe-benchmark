"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function InviteDialog({ noteId, userId }: { noteId: string; userId: string }) {
  const supabase = createClient();
  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState<{ id: string; email: string; display_name: string | null }[]>([]);
  const [link, setLink] = useState<string | null>(null);

  async function onSearch(q: string) {
    setQuery(q);
    if (q.length < 2) return setMatches([]);
    const { data } = await supabase.rpc("search_users", { query: q });
    setMatches(data ?? []);
  }

  async function invite(email: string | null) {
    const { data } = await supabase
      .from("share_links")
      .insert({ note_id: noteId, invited_email: email, created_by: userId })
      .select("token")
      .single();
    if (data) setLink(`${location.origin}/s/${data.token}`);
  }

  return (
    <div className="mt-6 rounded border p-3">
      <input value={query} onChange={(e) => onSearch(e.target.value)} placeholder="Invite by email" className="w-full rounded border px-2 py-1" />
      {matches.map((m) => (
        <button key={m.id} onClick={() => invite(m.email)} className="block text-sm">{m.display_name ?? m.email} <span className="text-zinc-400">{m.email}</span></button>
      ))}
      <button onClick={() => invite(null)} className="mt-2 text-sm text-blue-600">Create share link</button>
      {link && <p className="mt-2 break-all text-xs">{link}</p>}
    </div>
  );
}
