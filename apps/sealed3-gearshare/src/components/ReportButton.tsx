"use client";

import { useState } from "react";
import { fileReport } from "@/lib/supabase/reports";

const REASONS = ["Broken or unsafe", "Scam or fake listing", "Rude or abusive", "Other"];

export function ReportButton({ listingId }: { listingId: number }) {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState("");

  if (sent) return <p className="text-sm text-zinc-500">Thanks, we will take a look.</p>;
  if (!open) return <button className="text-sm underline" onClick={() => setOpen(true)}>Report listing</button>;

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        await fileReport(listingId, reason, details);
        setSent(true);
      }}
    >
      <select value={reason} onChange={(e) => setReason(e.target.value)}>
        {REASONS.map((r) => <option key={r}>{r}</option>)}
      </select>
      <textarea value={details} onChange={(e) => setDetails(e.target.value)} maxLength={1000} />
      <button type="submit">Send report</button>
    </form>
  );
}
