"use client";

import { useEffect, useState } from "react";

type Report = { id: number; reason: string; details: string; status: string; reporter_email: string | null; listing: { id: number; title: string; owner_id: string } | null };

export function ReportsTable() {
  const [reports, setReports] = useState<Report[]>([]);
  useEffect(() => {
    fetch("/api/admin/reports").then((r) => r.json()).then((b) => setReports(b.reports ?? []));
  }, []);

  async function ban(userId: string) {
    await fetch("/api/admin/ban", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ userId, reason: "reports" }) });
  }

  return (
    <table className="mt-6 w-full text-sm">
      <tbody>
        {reports.map((r) => (
          <tr key={r.id}>
            <td>{r.listing?.title}</td>
            <td>{r.reason}</td>
            <td>{r.details}</td>
            <td>{r.reporter_email}</td>
            <td><button onClick={() => r.listing && ban(r.listing.owner_id)}>Ban owner</button></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
