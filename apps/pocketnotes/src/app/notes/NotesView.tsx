"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { createClient } from "@/lib/supabase/client";
import NoteEditor from "@/components/notes/NoteEditor";
import Attachments from "@/components/notes/Attachments";
import InviteDialog from "@/components/notes/InviteDialog";
import UpgradeButton from "@/components/notes/UpgradeButton";

// heavy (jszip), only load when someone clicks Export
const ExportDialog = dynamic(() => import("@/components/notes/ExportDialog"), { ssr: false });
const EmojiPicker = dynamic(() => import("@/components/notes/EmojiPicker"), { ssr: false });

type Note = { id: string; title: string; body: string; is_pinned: boolean; updated_at: string };

export default function NotesView({ userId, notebooks }: { userId: string; notebooks: { id: string; title: string }[] }) {
  const supabase = createClient();
  const [notes, setNotes] = useState<Note[]>([]);
  const [active, setActive] = useState<Note | null>(null);
  const [showExport, setShowExport] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);

  useEffect(() => {
    supabase
      .from("notes")
      .select("id, title, body, is_pinned, updated_at")
      .order("updated_at", { ascending: false })
      .then(({ data }) => setNotes(data ?? []));
  }, []);

  return (
    <div className="grid h-screen grid-cols-[260px_1fr]">
      <aside className="border-r p-3">
        {notebooks.map((nb) => (
          <div key={nb.id} className="text-sm text-zinc-500">{nb.title}</div>
        ))}
        {notes.map((n) => (
          <button key={n.id} onClick={() => setActive(n)} className="block w-full truncate py-1 text-left">{n.title || "Untitled"}</button>
        ))}
        <button onClick={() => setShowExport(true)} className="mt-4 text-sm text-blue-600">Export everything</button>
        <UpgradeButton />
      </aside>
      <section className="p-6">
        {active && (
          <>
            <NoteEditor note={active} onEmoji={() => setShowEmoji(true)} />
            <Attachments userId={userId} noteId={active.id} />
            <InviteDialog noteId={active.id} userId={userId} />
          </>
        )}
      </section>
      {showExport && <ExportDialog onClose={() => setShowExport(false)} userId={userId} />}
      {showEmoji && <EmojiPicker onClose={() => setShowEmoji(false)} />}
    </div>
  );
}
