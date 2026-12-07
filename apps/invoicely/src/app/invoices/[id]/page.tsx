"use client";

import { use, useEffect, useState } from "react";

export default function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [invoice, setInvoice] = useState<any>(null);

  useEffect(() => {
    fetch(`/api/invoices/${id}`).then(async (r) => r.ok && setInvoice((await r.json()).invoice));
  }, [id]);

  if (!invoice) return null;
  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <h1 className="text-2xl font-semibold">Invoice {invoice.number}</h1>
      <p className="mt-2">{invoice.customer.name} · {invoice.customer.email}</p>
      <p className="mt-2 text-3xl">{(invoice.amountCents / 100).toFixed(2)} {invoice.currency}</p>
      <a href={`/api/invoices/${invoice.id}/send`} className="mt-6 inline-block rounded bg-indigo-600 px-4 py-2 text-white">Send to customer</a>
    </main>
  );
}
