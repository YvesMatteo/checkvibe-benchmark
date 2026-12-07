"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Row = { id: number; number: string; amountCents: number; currency: string; status: string; customer: { name: string } };

export default function Dashboard() {
  const [invoices, setInvoices] = useState<Row[]>([]);

  useEffect(() => {
    fetch("/api/invoices").then(async (r) => {
      if (r.status === 401) return (location.href = "/login");
      setInvoices((await r.json()).invoices);
    });
  }, []);

  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <h1 className="text-2xl font-semibold">Invoices</h1>
      <table className="mt-6 w-full text-sm">
        <tbody>
          {invoices.map((inv) => (
            <tr key={inv.id}>
              <td><Link href={`/invoices/${inv.id}`}>{inv.number}</Link></td>
              <td>{inv.customer.name}</td>
              <td>{(inv.amountCents / 100).toFixed(2)} {inv.currency}</td>
              <td>{inv.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}
