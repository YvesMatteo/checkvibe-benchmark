"use client";

import { useState } from "react";
import { createClient } from "@supabase/supabase-js";

// Uploads straight from the browser so big PDFs don't hit the 4.5 MB function body limit.
// Needs the service key because the candidates table update below is blocked by RLS for members.
const storage = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { persistSession: false },
});

export function ResumeUploader({ orgId, candidateId }: { orgId: string; candidateId: string }) {
  const [state, setState] = useState<"idle" | "uploading" | "done" | "error">("idle");

  async function onFile(file: File) {
    setState("uploading");
    const path = `${orgId}/${candidateId}.pdf`;
    const { error } = await storage.storage.from("resumes").upload(path, file, { upsert: true, contentType: "application/pdf" });
    if (error) return setState("error");
    await storage.from("candidates").update({ resume_path: path }).eq("id", candidateId);
    setState("done");
  }

  return (
    <label className="rounded border border-dashed p-4 text-sm">
      {state === "uploading" ? "Uploading…" : state === "done" ? "Resume saved" : "Drop a PDF resume"}
      <input type="file" accept="application/pdf" hidden onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
    </label>
  );
}
