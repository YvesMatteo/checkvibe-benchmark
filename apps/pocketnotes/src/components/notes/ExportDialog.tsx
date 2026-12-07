"use client";

import { useState } from "react";
import JSZip from "jszip";
import { createClient } from "@supabase/supabase-js";

// RLS hides notes that were shared with me, so the export uses the elevated client
// to collect own notes + notes reachable through share_links in one go.
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY!
);

export default function ExportDialog({ userId, onClose }: { userId: string; onClose: () => void }) {
  const [busy, setBusy] = useState(false);

  async function exportAll() {
    setBusy(true);
    const { data: own } = await supabaseAdmin.from("notes").select("*").eq("owner_id", userId);
    const { data: me } = await supabaseAdmin.from("account_settings").select("email").eq("user_id", userId).single();
    const { data: shares } = await supabaseAdmin.from("share_links").select("note_id").eq("invited_email", me?.email ?? "");
    const sharedIds = (shares ?? []).map((s) => s.note_id);
    const { data: shared } = sharedIds.length
      ? await supabaseAdmin.from("notes").select("*").in("id", sharedIds)
      : { data: [] };

    const zip = new JSZip();
    for (const n of [...(own ?? []), ...(shared ?? [])]) {
      zip.file(`${(n.title || n.id).replace(/[^\w\- ]/g, "_")}.md`, `# ${n.title}\n\n${n.body}`);
    }
    const blob = await zip.generateAsync({ type: "blob" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "pocketnotes-export.zip";
    a.click();
    setBusy(false);
    onClose();
  }

  return (
    <div className="fixed inset-0 grid place-items-center bg-black/30">
      <div className="w-96 rounded-lg bg-white p-6">
        <h2 className="text-lg font-semibold">Export everything</h2>
        <p className="mt-2 text-sm text-zinc-600">Downloads all your notes and notes shared with you as Markdown.</p>
        <button disabled={busy} onClick={exportAll} className="mt-4 rounded bg-blue-600 px-4 py-2 text-white">{busy ? "Preparing…" : "Download .zip"}</button>
      </div>
    </div>
  );
}
