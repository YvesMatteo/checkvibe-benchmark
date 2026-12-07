"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { createClient } from "@/lib/supabase/client";

export default function NoteEditor({ note, onEmoji }: { note: { id: string; title: string; body: string }; onEmoji: () => void }) {
  const supabase = createClient();
  const editor = useEditor({
    extensions: [StarterKit],
    content: note.body,
    immediatelyRender: false,
    onUpdate: ({ editor }) => {
      supabase.from("notes").update({ body: editor.getHTML(), updated_at: new Date().toISOString() }).eq("id", note.id).then();
    },
  });

  return (
    <div>
      <div className="flex items-center gap-2">
        <h1 className="text-2xl font-semibold">{note.title}</h1>
        <button onClick={onEmoji} aria-label="Insert emoji" className="text-zinc-400">☺</button>
      </div>
      <EditorContent editor={editor} className="prose mt-4" />
    </div>
  );
}
