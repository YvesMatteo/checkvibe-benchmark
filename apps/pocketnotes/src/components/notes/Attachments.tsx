"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function Attachments({ userId, noteId }: { userId: string; noteId: string }) {
  const supabase = createClient();
  const [files, setFiles] = useState<{ name: string; url: string }[]>([]);

  async function refresh() {
    const { data } = await supabase.storage.from("attachments").list(`${userId}/${noteId}`);
    setFiles(
      (data ?? []).map((f) => ({
        name: f.name,
        url: supabase.storage.from("attachments").getPublicUrl(`${userId}/${noteId}/${f.name}`).data.publicUrl,
      }))
    );
  }

  useEffect(() => { refresh(); }, [noteId]);

  async function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    await supabase.storage.from("attachments").upload(`${userId}/${noteId}/${file.name}`, file, { upsert: true });
    refresh();
  }

  return (
    <div className="mt-6">
      <input type="file" onChange={onUpload} />
      <ul className="mt-2 text-sm">
        {files.map((f) => (
          <li key={f.name}><a href={f.url} target="_blank" rel="noreferrer" className="text-blue-600">{f.name}</a></li>
        ))}
      </ul>
    </div>
  );
}
